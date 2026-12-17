/**
 * Order business logic.
 *
 * RISK — do not casually rewrite these parts (behavior must stay identical):
 * - createOrder / stock reduce+restore inside Mongo transactions
 * - per-seller item status rollup → overall orderStatus
 * - delivery scan advance (shipped → out_for_delivery → delivered)
 * - seller cancel + assignment sync
 * - admin overview aggregations
 *
 * Prefer clear comments and small helpers; leave pipeline/transaction math as-is.
 */
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Cart from '../cart/cart.model.js'
import User from '../user/user.model.js'
import Product from '../product/product.model.js'
import Variant from '../variants/variant.model.js'
import { syncProductSummary, toBuyable } from '../variants/variant.service.js'
import { getUserAddress } from '../address/address.service.js'
import Order from './order.model.js'
import { createLabelPdf } from './order.label.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  openDeliveryJob,
  partnerInArea,
  needAcceptedJob,
  syncJobStatus,
  cancelJob,
  updateJobItems
} from '../delivery/assignment.service.js'
import DeliveryAssignment from '../delivery/assignment.model.js'
import { announceOrder } from './order.live.js'

const SHIPPING_FEE_PAISE = 6000 // ₹60 — keep exact value
const ESTIMATED_DELIVERY_DAYS = 7
const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'processing']
const NAME_ATTRIBUTES = ['Color', 'Size', 'Material']

// The steps of an order, in order. Each store moves its own items along them.
const ORDER_STAGES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered'
]
const SENT_STAGES = ['shipped', 'out_for_delivery', 'delivered']

// ---------- Small helpers ----------

// Returns the date when the order should arrive (today + 7 days, midnight).
const getEstimatedDeliveryAt = (fromDate = new Date()) => {
  const date = new Date(fromDate)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + ESTIMATED_DELIVERY_DAYS)
  return date
}

// Builds a unique order number like MH-1700000000000-9F2A...
const generateOrderNumber = () => {
  const randomCode = randomBytes(8).toString('hex').toUpperCase()
  return `MH-${Date.now()}-${randomCode}`
}

// How many orders to skip to reach this page.
const getSkipCount = (page, limit) => {
  return (page - 1) * limit
}

// Builds the pagination object the client expects.
const buildPagination = (page, limit, totalOrders) => {
  return {
    currentPage: page,
    limit,
    totalOrders,
    totalPages: Math.ceil(totalOrders / limit)
  }
}

// Escapes special regex characters in a search string.
const escapeRegex = (value) => {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Old orders saved "options" instead of a name. Builds a name like "Black/XXL/Cotton".
const buildVariantNameFromOptions = (options) => {
  let optionsObject = options || {}

  if (options instanceof Map) {
    optionsObject = Object.fromEntries(options)
  }

  const nameParts = []

  for (const attribute of NAME_ATTRIBUTES) {
    for (const [key, value] of Object.entries(optionsObject)) {
      if (key.toLowerCase() === attribute.toLowerCase() && value) {
        nameParts.push(value)
        break
      }
    }
  }

  return nameParts.join('/')
}

// Turns a Mongoose order into the plain shape the client receives.
const serializeOrder = (order) => {
  let orderData = order

  if (typeof order.toObject === 'function') {
    orderData = order.toObject({ flattenMaps: true })
  }

  const items = []

  for (const savedItem of orderData.items || []) {
    const item = { ...savedItem }
    delete item.options
    item.name = savedItem.name || buildVariantNameFromOptions(savedItem.options)
    items.push(item)
  }

  const estimatedDeliveryAt =
    orderData.estimatedDeliveryAt || getEstimatedDeliveryAt(orderData.createdAt)

  return { ...orderData, items, estimatedDeliveryAt }
}

// Copies only the address fields we store on an order.
const copyShippingAddress = (address) => {
  return {
    fullName: address.fullName,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country
  }
}

// Runs work inside a MongoDB transaction, then closes the session.
const runInTransaction = async (session, work) => {
  try {
    session.startTransaction()
    const result = await work()
    await session.commitTransaction()
    return result
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction()
    }
    throw error
  } finally {
    await session.endSession()
  }
}

// ---------- Stock ----------

// Takes the ordered quantity out of stock (variant or product).
const reduceStock = async (product, variant, quantity, session) => {
  const hasEnoughStock = mongoose.trusted({ $gte: quantity })
  let updateResult

  if (variant._id) {
    updateResult = await Variant.updateOne(
      { _id: variant._id, stock: hasEnoughStock },
      { $inc: { stock: -quantity } },
      { session }
    )
  } else {
    updateResult = await Product.updateOne(
      { _id: product._id, status: 'active', stockQuantity: hasEnoughStock },
      { $inc: { stockQuantity: -quantity } },
      { session }
    )
  }

  if (updateResult.modifiedCount === 0) {
    throw new ApiError(409, 'Insufficient stock')
  }

  if (variant._id) {
    await syncProductSummary(product._id, session)
  }
}

// Puts the quantity of a cancelled item back into stock.
const restoreStock = async (item, session) => {
  let updateResult

  if (item.variantId) {
    updateResult = await Variant.updateOne(
      { _id: item.variantId },
      { $inc: { stock: item.quantity } },
      { session }
    )
  } else {
    updateResult = await Product.updateOne(
      { _id: item.product },
      { $inc: { stockQuantity: item.quantity } },
      { session }
    )
  }

  if (updateResult.modifiedCount === 0) {
    throw new ApiError(409, 'Unable to restore product stock')
  }

  if (item.variantId) {
    await syncProductSummary(item.product, session)
  }
}

// ---------- Customer orders ----------

// Loads the buyable variant (or product defaults) for one cart line.
const getBuyableForCartItem = async (cartItem, product, session) => {
  if (cartItem.variant) {
    const savedVariant = await Variant.findOne({
      _id: cartItem.variant,
      productId: product._id
    }).session(session)

    if (!savedVariant) {
      return null
    }

    return toBuyable(savedVariant)
  }

  return {
    _id: null,
    name: '',
    sku: product.sku || product.slug.toUpperCase(),
    pricePaise: product.pricePaise,
    trackInventory: product.trackInventory
  }
}

// Turns one cart item into an order item. Returns null if it cannot be bought any more.
const buildOrderItem = async (cartItem, session) => {
  const product = await Product.findOne({
    _id: cartItem.product,
    status: 'active'
  }).session(session)

  if (!product) {
    return null
  }

  const buyable = await getBuyableForCartItem(cartItem, product, session)

  if (!buyable) {
    return null
  }

  if (!Number.isInteger(buyable.pricePaise) || buyable.pricePaise < 1) {
    throw new ApiError(400, 'Product has an invalid price')
  }

  const quantity = cartItem.quantity

  if (buyable.trackInventory) {
    await reduceStock(product, buyable, quantity, session)
  }

  return {
    product: product._id,
    seller: product.seller,
    variantId: buyable._id,
    productName: product.title,
    name: buyable.name,
    sku: buyable.sku,
    pricePaise: buyable.pricePaise,
    quantity,
    trackInventory: buyable.trackInventory,
    lineTotalPaise: buyable.pricePaise * quantity
  }
}

// Builds order items from every cart line and returns the subtotal.
const buildOrderItemsFromCart = async (cart, session) => {
  const orderItems = []
  let subtotalPaise = 0

  for (const cartItem of cart.items) {
    const orderItem = await buildOrderItem(cartItem, session)

    if (orderItem) {
      orderItems.push(orderItem)
      subtotalPaise = subtotalPaise + orderItem.lineTotalPaise
    }
  }

  return { orderItems, subtotalPaise }
}

// Reads cart + address and returns the money totals used at checkout / Razorpay.
export const getCheckoutQuote = async ({ userId, addressId, session = null }) => {
  const cartQuery = Cart.findOne({ user: userId })
  const cart = session ? await cartQuery.session(session) : await cartQuery

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty')
  }

  const address = await getUserAddress({ addressId, userId, session })
  const { orderItems, subtotalPaise } = await buildOrderItemsFromCart(cart, session)

  if (orderItems.length === 0) {
    throw new ApiError(400, 'The items in your cart are no longer available')
  }

  return {
    cart,
    address,
    orderItems,
    subtotalPaise,
    shippingFeePaise: SHIPPING_FEE_PAISE,
    totalPaise: subtotalPaise + SHIPPING_FEE_PAISE
  }
}

// Creates an order from the user's cart and clears the cart.
// COD: paymentMethod=cod, paymentStatus=pending (pay on delivery).
// Razorpay (after successful Checkout): paymentMethod=razorpay, paymentStatus=paid.
export const createOrder = async ({
  userId,
  addressId,
  paymentMethod = 'cod',
  paymentStatus,
  session: outerSession = null
}) => {
  if (!['cod', 'razorpay'].includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method')
  }

  // Online checkout must only create an order after Razorpay verify
  if (paymentMethod === 'razorpay' && paymentStatus !== 'paid') {
    throw new ApiError(400, 'Pay online first, then the order is created')
  }

  const resolvedPaymentStatus =
    paymentStatus || (paymentMethod === 'cod' ? 'pending' : 'paid')

  const run = async session => {
    const quote = await getCheckoutQuote({ userId, addressId, session })

    const user = await User.findOne({ _id: userId, status: 'active' })
      .select('name email')
      .session(session)

    if (!user) {
      throw new ApiError(404, 'User not found')
    }

    const newOrderData = {
      orderNumber: generateOrderNumber(),
      user: userId,
      items: quote.orderItems,
      shippingAddress: copyShippingAddress(quote.address),
      subtotalPaise: quote.subtotalPaise,
      shippingFeePaise: quote.shippingFeePaise,
      estimatedDeliveryAt: getEstimatedDeliveryAt(),
      totalPaise: quote.totalPaise,
      orderStatus: 'pending',
      paymentStatus: resolvedPaymentStatus,
      paymentMethod
    }

    const [order] = await Order.create([newOrderData], { session })

    quote.cart.items = []
    await quote.cart.save({ session })

    return serializeOrder(order)
  }

  let createdOrder

  if (outerSession) {
    createdOrder = await run(outerSession)
  } else {
    const session = await mongoose.startSession()
    createdOrder = await runInTransaction(session, () => run(session))
  }

  // Tell the sellers about the new order
  await announceOrder(createdOrder)

  return createdOrder
}

/** Maps order documents to the client serializeOrder shape. */
const serializeOrderList = (orders) => {
  const serializedOrders = []

  for (const order of orders) {
    serializedOrders.push(serializeOrder(order))
  }

  return serializedOrders
}

// Lists the logged-in user's orders with pagination.
export const getMyOrders = async ({ userId, page = 1, limit = 10 }) => {
  const [orders, totalOrders] = await Promise.all([
    Order.find({ user: userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments({ user: userId })
  ])

  return {
    orders: serializeOrderList(orders),
    pagination: buildPagination(page, limit, totalOrders)
  }
}

// Returns one order owned by the logged-in user.
export const getOrderById = async ({ userId, orderId }) => {
  const order = await Order.findOne({ _id: orderId, user: userId }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  return serializeOrder(order)
}

// True when the customer is still allowed to cancel the whole order.
const canCustomerCancelOrder = (order) => {
  if (!CANCELLABLE_STATUSES.includes(order.orderStatus)) {
    return false
  }

  for (const item of order.items) {
    if (SENT_STAGES.includes(item.sellerStatus)) {
      return false
    }
  }

  return true
}

// Cancels the customer's order and restores stock for active items.
export const cancelOrder = async ({ userId, orderId }) => {
  const session = await mongoose.startSession()

  const cancelledOrder = await runInTransaction(session, async () => {
    const order = await Order.findOne({ _id: orderId, user: userId }).session(session)

    if (!order) {
      throw new ApiError(404, 'Order not found')
    }

    if (!canCustomerCancelOrder(order)) {
      throw new ApiError(400, 'This order cannot be cancelled')
    }

    for (const item of order.items) {
      // Stock of a store-cancelled item was already returned
      if (item.trackInventory && item.sellerStatus !== 'cancelled') {
        await restoreStock(item, session)
      }
    }

    order.orderStatus = 'cancelled'
    await order.save({ session })
    await cancelJob(order, session)

    return serializeOrder(order)
  })

  await announceOrder(cancelledOrder)

  return cancelledOrder
}

// ---------- Seller orders ----------

// Where one item is. Older orders saved shipping and delivery on the whole order only.
const getItemStage = (order, item) => {
  if (item.sellerStatus === 'cancelled') {
    return 'cancelled'
  }

  const itemOwnStatus = item.sellerStatus || 'pending'
  const orderWholeStatus = order.orderStatus

  const orderIsFurtherAlong =
    SENT_STAGES.includes(orderWholeStatus) &&
    ORDER_STAGES.indexOf(orderWholeStatus) > ORDER_STAGES.indexOf(itemOwnStatus)

  if (orderIsFurtherAlong) {
    return orderWholeStatus
  }

  return itemOwnStatus
}

// Sets order.orderStatus from its items. Never moves the order backwards.
const updateOrderStatusFromItems = (order) => {
  const activeStages = []

  for (const item of order.items) {
    const stage = getItemStage(order, item)
    if (stage !== 'cancelled') {
      activeStages.push(stage)
    }
  }

  if (activeStages.length === 0) {
    order.orderStatus = 'cancelled'
    return
  }

  let slowestStageIndex = ORDER_STAGES.length

  for (const stage of activeStages) {
    const stageIndex = ORDER_STAGES.indexOf(stage)
    if (stageIndex < slowestStageIndex) {
      slowestStageIndex = stageIndex
    }
  }

  const currentStageIndex = ORDER_STAGES.indexOf(order.orderStatus)
  const nextStageIndex = Math.max(slowestStageIndex, currentStageIndex)
  order.orderStatus = ORDER_STAGES[nextStageIndex]
}

// True when this order item belongs to the given seller.
const itemBelongsToSeller = (item, sellerId) => {
  return item.seller.toString() === sellerId.toString()
}

// Returns the order with only this seller's items.
const getOrderForSeller = (order, sellerId) => {
  const orderData = serializeOrder(order)
  const sellerItems = []

  for (const item of orderData.items) {
    if (itemBelongsToSeller(item, sellerId)) {
      sellerItems.push(item)
    }
  }

  return { ...orderData, items: sellerItems }
}

// Builds lookup maps from product/variant ids to their first image URL.
const buildImageLookups = (variants, products) => {
  const variantImagesByKey = new Map()
  const productImagesById = new Map()

  for (const variant of variants) {
    const imageUrl = variant.images?.[0]?.url
    const nameKey = `${variant.productId}|${String(variant.variantName).toLowerCase()}`
    variantImagesByKey.set(String(variant._id), imageUrl)
    variantImagesByKey.set(nameKey, imageUrl)
  }

  for (const product of products) {
    productImagesById.set(String(product._id), product.images?.[0]?.url)
  }

  return { variantImagesByKey, productImagesById }
}

// Picks the best image URL for one order item.
const getItemImageUrl = (item, variantImagesByKey, productImagesById) => {
  const byVariantId = variantImagesByKey.get(String(item.variantId))
  if (byVariantId) return byVariantId

  const nameKey = `${item.product}|${String(item.name).toLowerCase()}`
  const byVariantName = variantImagesByKey.get(nameKey)
  if (byVariantName) return byVariantName

  return productImagesById.get(String(item.product)) || null
}

// Adds each item a photo: variant first image, or product first image.
const addItemImages = async (orders) => {
  const productIds = []

  for (const order of orders) {
    for (const item of order.items) {
      if (item.product) {
        productIds.push(item.product)
      }
    }
  }

  const [variants, products] = await Promise.all([
    Variant.find({ productId: mongoose.trusted({ $in: productIds }) })
      .select('productId variantName images')
      .lean(),
    Product.find({ _id: mongoose.trusted({ $in: productIds }) }).select('images').lean()
  ])

  const { variantImagesByKey, productImagesById } = buildImageLookups(variants, products)
  const ordersWithImages = []

  for (const order of orders) {
    const itemsWithImages = []

    for (const item of order.items) {
      itemsWithImages.push({
        ...item,
        image: getItemImageUrl(item, variantImagesByKey, productImagesById)
      })
    }

    ordersWithImages.push({ ...order, items: itemsWithImages })
  }

  return ordersWithImages
}

// Builds the Mongo filter for the seller order list (optional search).
const buildSellerOrdersFilter = (sellerId, search) => {
  const filter = { 'items.seller': sellerId }

  if (!search) {
    return filter
  }

  const pattern = new RegExp(escapeRegex(search), 'i')
  filter.$or = [
    { orderNumber: pattern },
    { 'shippingAddress.fullName': pattern },
    {
      items: mongoose.trusted({
        $elemMatch: { seller: sellerId, productName: pattern }
      })
    }
  ]

  return filter
}

// Lists orders that include this seller's items.
export const getOrdersBySeller = async ({ sellerId, page = 1, limit = 10, search }) => {
  const filter = buildSellerOrdersFilter(sellerId, search)

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments(filter)
  ])

  const scopedOrders = []
  for (const order of orders) {
    scopedOrders.push(getOrderForSeller(order, sellerId))
  }

  return {
    orders: await addItemImages(scopedOrders),
    pagination: buildPagination(page, limit, totalOrders)
  }
}

// True when the seller can still cancel at least one of their items.
const sellerCanCancelAnyItem = (order, sellerItems) => {
  if (['cancelled', 'returned'].includes(order.orderStatus)) {
    return false
  }

  for (const item of sellerItems) {
    if (CANCELLABLE_STATUSES.includes(getItemStage(order, item))) {
      return true
    }
  }

  return false
}

// One order for a seller: own items with photos, customer, and cancel flag.
export const getOrderByIdForSeller = async ({ sellerId, orderId }) => {
  const order = await Order.findOne({ _id: orderId, 'items.seller': sellerId }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  const [scopedOrder] = await addItemImages([getOrderForSeller(order, sellerId)])
  const customer = await User.findById(order.user).select('name email createdAt').lean()

  return {
    ...scopedOrder,
    customer,
    otherStoreItems: order.items.length - scopedOrder.items.length,
    canCancel: sellerCanCancelAnyItem(order, scopedOrder.items)
  }
}

// Marks this seller's active items as cancelled and restores their stock.
const cancelSellerItems = async (items, reason, session) => {
  for (const item of items) {
    if (item.trackInventory) {
      await restoreStock(item, session)
    }

    item.sellerStatus = 'cancelled'
    item.cancelReason = reason
    item.cancelledAt = new Date()
  }
}

// Lowers order totals after a partial seller cancel (when the order is not fully cancelled).
const reduceTotalsForCancelledItems = (order, cancelledItems) => {
  let removedPaise = 0

  for (const item of cancelledItems) {
    removedPaise = removedPaise + item.lineTotalPaise
  }

  order.subtotalPaise -= removedPaise
  order.totalPaise -= removedPaise
}

// Syncs delivery assignment after a seller cancel.
const syncAssignmentAfterSellerCancel = async (order, sellerId, session) => {
  if (order.orderStatus === 'cancelled') {
    await cancelJob(order, session)
    return
  }

  if (['processing', 'shipped'].includes(order.orderStatus)) {
    await openDeliveryJob(order, session, { sellerId })
    await updateJobItems(order, session)
  }
}

// A store cancels its own items. Other stores' items in the same order stay.
export const cancelOrderBySeller = async ({ sellerId, orderId, reason }) => {
  const session = await mongoose.startSession()
  let changedOrder = null

  const result = await runInTransaction(session, async () => {
    const order = await Order.findOne({ _id: orderId, 'items.seller': sellerId }).session(session)

    if (!order) {
      throw new ApiError(404, 'Order not found')
    }

    if (['cancelled', 'returned'].includes(order.orderStatus)) {
      throw new ApiError(409, `This order is ${order.orderStatus}`)
    }

    const itemsToCancel = []

    for (const item of order.items) {
      if (itemBelongsToSeller(item, sellerId) && item.sellerStatus !== 'cancelled') {
        itemsToCancel.push(item)
      }
    }

    if (itemsToCancel.length === 0) {
      throw new ApiError(409, 'These items are already cancelled')
    }

    for (const item of itemsToCancel) {
      if (!CANCELLABLE_STATUSES.includes(getItemStage(order, item))) {
        throw new ApiError(409, 'These items are already sent and cannot be cancelled')
      }
    }

    await cancelSellerItems(itemsToCancel, reason, session)
    updateOrderStatusFromItems(order)

    if (order.orderStatus !== 'cancelled') {
      reduceTotalsForCancelledItems(order, itemsToCancel)
    }

    await order.save({ session })
    await syncAssignmentAfterSellerCancel(order, sellerId, session)

    changedOrder = order
    return getOrderForSeller(order, sellerId)
  })

  await announceOrder(changedOrder)

  return result
}

/** Collects line items that belong to this seller. */
const collectSellerItems = (order, sellerId) => {
  const sellerItems = []

  for (const item of order.items) {
    if (itemBelongsToSeller(item, sellerId)) {
      sellerItems.push(item)
    }
  }

  return sellerItems
}

/**
 * Ensures every seller item is in expectedStatus before moving to nextStatus.
 * Throws the same 409 message as before when any item is wrong.
 */
const assertSellerItemsHaveStatus = (sellerItems, expectedStatus, nextStatus) => {
  for (const item of sellerItems) {
    if (item.sellerStatus !== expectedStatus) {
      throw new ApiError(
        409,
        `Seller items must be ${expectedStatus} before they can be ${nextStatus}`
      )
    }
  }
}

/** Sets sellerStatus on each of the seller's items. */
const setSellerItemsStatus = (sellerItems, nextStatus) => {
  for (const item of sellerItems) {
    item.sellerStatus = nextStatus
  }
}

// Moves all of the seller's items from expectedStatus to nextStatus.
// RISK: transaction + openDeliveryJob side effect — keep behavior identical.
const updateSellerOrderStatus = async ({ sellerId, orderId, expectedStatus, nextStatus }) => {
  const session = await mongoose.startSession()

  try {
    let updatedOrder

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        'items.seller': sellerId
      }).session(session)

      if (!order) {
        throw new ApiError(404, 'Order not found')
      }

      if (['cancelled', 'returned', 'delivered'].includes(order.orderStatus)) {
        throw new ApiError(409, `This order is ${order.orderStatus}`)
      }

      const sellerItems = collectSellerItems(order, sellerId)
      assertSellerItemsHaveStatus(sellerItems, expectedStatus, nextStatus)
      setSellerItemsStatus(sellerItems, nextStatus)

      updateOrderStatusFromItems(order)
      await order.save({ session })

      // When every store has its label, riders near the seller store are offered the job
      if (order.orderStatus === 'processing' && nextStatus === 'processing') {
        await openDeliveryJob(order, session, { sellerId })
      }

      updatedOrder = order
    })

    // The change is saved now, so tell everyone who looks at this order
    await announceOrder(updatedOrder)

    return getOrderForSeller(updatedOrder, sellerId)
  } finally {
    await session.endSession()
  }
}

// Seller confirms their pending items.
export const confirmOrderBySeller = async ({ sellerId, orderId }) => {
  return updateSellerOrderStatus({
    sellerId,
    orderId,
    expectedStatus: 'pending',
    nextStatus: 'confirmed'
  })
}

// Seller starts processing their confirmed items.
export const processOrderBySeller = async ({ sellerId, orderId }) => {
  return updateSellerOrderStatus({
    sellerId,
    orderId,
    expectedStatus: 'confirmed',
    nextStatus: 'processing'
  })
}

// ---------- Delivery partner (scan label) ----------

// Builds the order payload a delivery partner sees after scanning a label.
const buildDeliveryScanResponse = (order, { partner = null, assignment = null } = {}) => {
  const orderData = serializeOrder(order)
  const orderStatus = orderData.orderStatus
  const isShippedOrFurther = SENT_STAGES.includes(orderStatus)

  const partnerOwnsAssignment =
    assignment &&
    partner &&
    assignment.acceptedBy &&
    String(assignment.acceptedBy) === String(partner._id)

  const isOpenForPartner =
    assignment?.status === 'open' &&
    partner &&
    partnerInArea(partner, {
      cityNorm: String(assignment.cityNorm || ''),
      stateNorm: String(assignment.stateNorm || ''),
      countryNorm: String(assignment.countryNorm || '')
    })

  const { fullName, city, state, country } = orderData.shippingAddress
  const canSeeContact = Boolean(partnerOwnsAssignment || isOpenForPartner)

  return {
    ...orderData,
    user: undefined,
    shippingAddress: canSeeContact
      ? orderData.shippingAddress
      : { fullName, city, state, country },
    contactHidden: !canSeeContact,
    isShipped: isShippedOrFurther,
    canAcceptAssignment: Boolean(isOpenForPartner),
    canMarkShipped: orderStatus === 'processing' && Boolean(partnerOwnsAssignment),
    assignmentId: assignment?._id ? String(assignment._id) : null,
    assignmentStatus: assignment?.status || null,
    isMyAssignment: Boolean(partnerOwnsAssignment),
    canStartDelivery: orderStatus === 'shipped' && Boolean(partnerOwnsAssignment),
    canMarkDelivered: orderStatus === 'out_for_delivery' && Boolean(partnerOwnsAssignment),
    isDelivered: orderStatus === 'delivered',
    isCancelled: orderStatus === 'cancelled' || orderStatus === 'returned'
  }
}

// Finds an order id from a barcode middle number or a full order number.
export const findOrderIdByNumber = async (barcodeOrOrderNumber) => {
  const isDigitsOnly = /^\d+$/.test(barcodeOrOrderNumber)
  const filter = isDigitsOnly
    ? { orderNumber: mongoose.trusted({ $regex: `^MH-${barcodeOrOrderNumber}-` }) }
    : { orderNumber: barcodeOrOrderNumber }

  const orders = await Order.find(filter).select('_id').limit(2).lean()

  if (orders.length === 0) {
    throw new ApiError(404, 'No order has this barcode')
  }

  if (orders.length > 1) {
    throw new ApiError(409, 'Type the full order number printed under the barcode')
  }

  return String(orders[0]._id)
}

// Loads one order for a delivery partner (creates an open job if needed).
export const getOrderForDelivery = async (orderId, partner) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const order = await Order.findById(orderId)

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  let assignment = await DeliveryAssignment.findOne({ order: orderId })

  if (!assignment && ['processing', 'shipped'].includes(order.orderStatus)) {
    assignment = await openDeliveryJob(order)
  }

  return buildDeliveryScanResponse(order, { partner, assignment })
}

// What the order must be before the rider can move it on.
const DELIVERY_STATUS_STEPS = {
  shipped: ['processing', 'This order is not waiting to be shipped'],
  out_for_delivery: ['shipped', 'Scan the label and mark this order as shipped first'],
  delivered: [
    'out_for_delivery',
    'Order must be out for delivery before it can be marked delivered'
  ]
}

// Applies a delivery status change to all non-cancelled items on the order.
const applyDeliveryStatusChange = async (order, nextStatus, session) => {
  for (const item of order.items) {
    if (item.sellerStatus !== 'cancelled') {
      item.sellerStatus = nextStatus
    }
  }

  updateOrderStatusFromItems(order)
  await order.save({ session })
}

// Moves an order forward after the delivery partner scans / updates it.
export const advanceOrderByDelivery = async ({ orderId, nextStatus, partner }) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const step = DELIVERY_STATUS_STEPS[nextStatus]

  if (!step) {
    throw new ApiError(400, 'Invalid delivery status')
  }

  const [expectedStatus, wrongStatusMessage] = step
  const acceptedAssignment = await needAcceptedJob(partner, orderId)
  const session = await mongoose.startSession()

  try {
    let updatedOrder = null
    let assignment = null

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session)

      if (!order) {
        throw new ApiError(404, 'Order not found')
      }

      if (order.orderStatus !== expectedStatus) {
        throw new ApiError(409, wrongStatusMessage)
      }

      await applyDeliveryStatusChange(order, nextStatus, session)

      // Shipping leaves the job itself unchanged, so keep the accepted one
      assignment = (await syncJobStatus(order, nextStatus, session)) || acceptedAssignment
      updatedOrder = order
    })

    await announceOrder(updatedOrder)

    return buildDeliveryScanResponse(updatedOrder.toObject({ flattenMaps: true }), {
      partner,
      assignment
    })
  } finally {
    await session.endSession()
  }
}

// ---------- Admin ----------

// Lists all orders for admin with pagination.
export const getAllOrders = async ({ page = 1, limit = 10 }) => {
  const [orders, totalOrders] = await Promise.all([
    Order.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments()
  ])

  return {
    orders: serializeOrderList(orders),
    pagination: buildPagination(page, limit, totalOrders)
  }
}

// ---------- Admin orders dashboard ----------

// '2026-01-31' -> midnight at the start of that day (UTC).
const getDayStart = (date) => {
  return new Date(`${date}T00:00:00.000Z`)
}

// Midnight at the start of the day after the given date (UTC).
const getDayAfter = (date) => {
  return new Date(getDayStart(date).getTime() + 24 * 60 * 60 * 1000)
}

// Aggregation stages: overall summary for the overview dashboard.
const SUMMARY_REPORT = [
  {
    $group: {
      _id: null,
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' },
      paidPaise: {
        $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalPaise', 0] }
      },
      items: {
        $sum: {
          $sum: {
            $map: {
              input: '$items',
              as: 'item',
              in: {
                $cond: [{ $eq: ['$$item.sellerStatus', 'cancelled'] }, 0, '$$item.quantity']
              }
            }
          }
        }
      },
      customers: { $addToSet: '$user' }
    }
  },
  {
    $project: {
      _id: 0,
      orders: 1,
      valuePaise: 1,
      paidPaise: 1,
      items: 1,
      customers: { $size: '$customers' },
      averagePaise: { $round: [{ $divide: ['$valuePaise', '$orders'] }, 0] }
    }
  }
]

// Aggregation stages: orders per day.
const DAILY_REPORT = [
  {
    $group: {
      _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' }
    }
  },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, date: '$_id', orders: 1, valuePaise: 1 } }
]

// Aggregation stages: totals by payment status.
const PAYMENT_REPORT = [
  {
    $group: {
      _id: '$paymentStatus',
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' }
    }
  },
  { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
]

// Aggregation stages: top 6 cities by order count.
const CITY_REPORT = [
  {
    $group: {
      _id: '$shippingAddress.city',
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' }
    }
  },
  { $sort: { orders: -1, _id: 1 } },
  { $limit: 6 },
  { $project: { _id: 0, city: '$_id', orders: 1, valuePaise: 1 } }
]

// Aggregation stages: top 6 sellers by sales value.
const SELLER_REPORT = [
  { $unwind: '$items' },
  { $match: { 'items.sellerStatus': { $ne: 'cancelled' } } },
  {
    $group: {
      _id: '$items.seller',
      valuePaise: { $sum: '$items.lineTotalPaise' },
      units: { $sum: '$items.quantity' }
    }
  },
  { $sort: { valuePaise: -1 } },
  { $limit: 6 },
  {
    $lookup: {
      from: 'sellers',
      localField: '_id',
      foreignField: '_id',
      pipeline: [{ $project: { storeName: 1 } }],
      as: 'seller'
    }
  },
  {
    $project: {
      _id: 0,
      name: { $ifNull: [{ $arrayElemAt: ['$seller.storeName', 0] }, 'Unknown store'] },
      valuePaise: 1,
      units: 1
    }
  }
]

// Aggregation stages: totals by order status.
const STATUS_REPORT = [
  {
    $group: {
      _id: '$orderStatus',
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' }
    }
  },
  { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
]

const EMPTY_SUMMARY = {
  orders: 0,
  valuePaise: 0,
  paidPaise: 0,
  items: 0,
  customers: 0,
  averagePaise: 0
}

// Builds the database filter for the admin overview (dates, payment, search).
const buildOverviewFilter = ({ startDate, endDate, paymentStatus, search }) => {
  const filter = {}

  if (startDate && endDate) {
    filter.createdAt = mongoose.trusted({
      $gte: getDayStart(startDate),
      $lt: getDayAfter(endDate)
    })
  }

  if (paymentStatus) {
    filter.paymentStatus = paymentStatus
  }

  if (search) {
    filter.orderNumber = mongoose.trusted({
      $regex: escapeRegex(search),
      $options: 'i'
    })
  }

  return filter
}

// Reads summary and total count from the facet aggregation result.
const readOverviewReports = (overviewResult) => {
  const reports = overviewResult[0] || {}
  let summary = EMPTY_SUMMARY
  let totalOrders = 0

  if (reports.summary && reports.summary[0]) {
    summary = reports.summary[0]
  }

  if (reports.total && reports.total[0]) {
    totalOrders = reports.total[0].count
  }

  return {
    summary,
    totalOrders,
    daily: reports.daily || [],
    payments: reports.payments || [],
    cities: reports.cities || [],
    sellers: reports.sellers || []
  }
}

// Admin dashboard: summary charts plus a paginated order list.
export const getAdminOrderOverview = async ({
  startDate,
  endDate,
  status,
  paymentStatus,
  search,
  page = 1,
  limit = 10
}) => {
  // Status counts ignore the status filter so every status stays visible
  const filterWithoutStatus = buildOverviewFilter({
    startDate,
    endDate,
    paymentStatus,
    search
  })
  const filter = { ...filterWithoutStatus }

  if (status) {
    filter.orderStatus = status
  }

  const [overviewResult, statuses, orders] = await Promise.all([
    Order.aggregate([
      { $match: filter },
      {
        $facet: {
          summary: SUMMARY_REPORT,
          daily: DAILY_REPORT,
          payments: PAYMENT_REPORT,
          cities: CITY_REPORT,
          sellers: SELLER_REPORT,
          total: [{ $count: 'count' }]
        }
      }
    ]),
    Order.aggregate([{ $match: filterWithoutStatus }, ...STATUS_REPORT]),
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .populate('user', 'name email')
      .lean()
  ])

  const reports = readOverviewReports(overviewResult)
  const serializedOrders = []

  for (const order of orders) {
    serializedOrders.push(serializeOrder(order))
  }

  return {
    summary: reports.summary,
    daily: reports.daily,
    statuses,
    payments: reports.payments,
    cities: reports.cities,
    sellers: reports.sellers,
    orders: serializedOrders,
    pagination: buildPagination(page, limit, reports.totalOrders)
  }
}

// Collects this seller's non-cancelled items for a shipping label.
const getSellerLabelItems = (order, sellerId) => {
  const items = []

  for (const item of order.items) {
    const belongsToSeller = String(item.seller) === String(sellerId)
    const isCancelled = item.sellerStatus === 'cancelled'

    if (belongsToSeller && !isCancelled) {
      items.push(item)
    }
  }

  return items
}

// Makes a shipping label (PDF) for one store's part of an order.
export const downloadLabel = async ({ sellerId, orderId }) => {
  const order = await Order.findOne({ _id: orderId, 'items.seller': sellerId }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  const items = getSellerLabelItems(order, sellerId)

  if (['cancelled', 'returned'].includes(order.orderStatus) || items.length === 0) {
    throw new ApiError(409, 'Cancelled items do not need a label')
  }

  for (const item of items) {
    if (getItemStage(order, item) === 'pending') {
      throw new ApiError(409, 'Confirm the order before downloading the label')
    }
  }

  for (const item of items) {
    const stage = getItemStage(order, item)
    if (stage === 'out_for_delivery' || stage === 'delivered') {
      throw new ApiError(409, 'This parcel has already left, so the label is closed')
    }
  }

  const [orderWithImages] = await addItemImages([{ ...order, items }])

  let isWholeOrderForSeller = true
  for (const item of order.items) {
    if (String(item.seller) !== String(sellerId)) {
      isWholeOrderForSeller = false
      break
    }
  }

  const pdf = await createLabelPdf({
    order,
    items: orderWithImages.items,
    wholeOrder: isWholeOrderForSeller
  })

  return { fileName: `label-${order.orderNumber}.pdf`, pdf }
}
