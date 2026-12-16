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
  ensureOpenDeliveryAssignment,
  partnerMatchesLocation,
  requireAcceptedAssignment,
  syncAssignmentWithOrderStatus,
  cancelAssignment,
  updateAssignmentItems
} from '../delivery/assignment.service.js'
import DeliveryAssignment from '../delivery/assignment.model.js'

const SHIPPING_FEE_PAISE = 6000 // ₹60
const ESTIMATED_DELIVERY_DAYS = 7
const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'processing']
const NAME_ATTRIBUTES = ['Color', 'Size', 'Material']

const getEstimatedDeliveryAt = (fromDate = new Date()) => {
  const date = new Date(fromDate)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + ESTIMATED_DELIVERY_DAYS)
  return date
}

// ---------- Small helpers ----------

// Example: MH-1700000000000-9F2A...
const generateOrderNumber = () => {
  const randomCode = randomBytes(8).toString('hex').toUpperCase()

  return `MH-${Date.now()}-${randomCode}`
}

// How many orders to skip to reach this page
const getSkip = (page, limit) => {
  return (page - 1) * limit
}

const getPagination = (page, limit, totalOrders) => {
  return {
    currentPage: page,
    limit,
    totalOrders,
    totalPages: Math.ceil(totalOrders / limit)
  }
}

// Old orders saved "options" instead of a name. Builds a name like "Black/XXL/Cotton".
const buildNameFromOptions = options => {
  let optionValues = options || {}

  if (options instanceof Map) {
    optionValues = Object.fromEntries(options)
  }

  const values = []

  for (const attribute of NAME_ATTRIBUTES) {
    // Look for the attribute without caring about capital letters
    for (const [key, value] of Object.entries(optionValues)) {
      if (key.toLowerCase() === attribute.toLowerCase() && value) {
        values.push(value)
        break
      }
    }
  }

  return values.join('/')
}

// The order in the shape the client receives
const serializeOrder = order => {
  let orderData = order

  // A Mongoose document must be turned into a plain object first
  if (typeof order.toObject === 'function') {
    orderData = order.toObject({ flattenMaps: true })
  }

  const items = (orderData.items || []).map(savedItem => {
    const item = { ...savedItem } // copy, so the original is not changed
    delete item.options
    item.name = savedItem.name || buildNameFromOptions(savedItem.options)

    return item
  })

  // Older orders may not have this field yet — derive it from the placed date
  const estimatedDeliveryAt =
    orderData.estimatedDeliveryAt || getEstimatedDeliveryAt(orderData.createdAt)

  return { ...orderData, items, estimatedDeliveryAt }
}

const copyShippingAddress = address => {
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

// A transaction: everything inside "work" is saved together, or nothing is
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

// Takes the ordered quantity out of stock
const reduceStock = async (product, variant, quantity, session) => {
  const enoughStock = mongoose.trusted({ $gte: quantity }) // $gte = greater or equal
  let result

  if (variant._id) {
    result = await Variant.updateOne(
      { _id: variant._id, stock: enoughStock },
      { $inc: { stock: -quantity } }, // $inc adds a number (here a negative one)
      { session }
    )
  } else {
    result = await Product.updateOne(
      { _id: product._id, status: 'active', stockQuantity: enoughStock },
      { $inc: { stockQuantity: -quantity } },
      { session }
    )
  }

  if (result.modifiedCount === 0) {
    throw new ApiError(409, 'Insufficient stock')
  }

  if (variant._id) {
    await syncProductSummary(product._id, session)
  }
}

// Puts the quantity of a cancelled item back into stock
const restoreStock = async (item, session) => {
  let result

  if (item.variantId) {
    result = await Variant.updateOne(
      { _id: item.variantId },
      { $inc: { stock: item.quantity } },
      { session }
    )
  } else {
    result = await Product.updateOne(
      { _id: item.product },
      { $inc: { stockQuantity: item.quantity } },
      { session }
    )
  }

  if (result.modifiedCount === 0) {
    throw new ApiError(409, 'Unable to restore product stock')
  }

  if (item.variantId) {
    await syncProductSummary(item.product, session)
  }
}

// ---------- Customer orders ----------

// Turns one cart item into an order item. Returns null if it cannot be bought any more.
const buildOrderItem = async (cartItem, session) => {
  const product = await Product.findOne({
    _id: cartItem.product,
    status: 'active'
  }).session(session)

  if (!product) {
    return null
  }

  // What is bought: a variant, or the product itself
  let variant

  if (cartItem.variant) {
    const savedVariant = await Variant.findOne({
      _id: cartItem.variant,
      productId: product._id
    }).session(session)

    if (!savedVariant) {
      return null
    }

    variant = toBuyable(savedVariant)
  } else {
    variant = {
      _id: null,
      name: '',
      sku: product.sku || product.slug.toUpperCase(),
      pricePaise: product.pricePaise,
      trackInventory: product.trackInventory
    }
  }

  if (!Number.isInteger(variant.pricePaise) || variant.pricePaise < 1) {
    throw new ApiError(400, 'Product has an invalid price')
  }

  const quantity = cartItem.quantity

  if (variant.trackInventory) {
    await reduceStock(product, variant, quantity, session)
  }

  return {
    product: product._id,
    seller: product.seller,
    variantId: variant._id,
    productName: product.title,
    name: variant.name,
    sku: variant.sku,
    pricePaise: variant.pricePaise,
    quantity,
    trackInventory: variant.trackInventory,
    lineTotalPaise: variant.pricePaise * quantity
  }
}

export const createOrder = async ({ userId, addressId }) => {
  const session = await mongoose.startSession()

  return runInTransaction(session, async () => {
    const cart = await Cart.findOne({ user: userId }).session(session)

    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Your cart is empty')
    }

    const user = await User.findOne({ _id: userId, status: 'active' })
      .select('name email')
      .session(session)

    if (!user) {
      throw new ApiError(404, 'User not found')
    }

    const address = await getUserAddress({ addressId, userId, session })

    const orderItems = []
    let subtotalPaise = 0

    for (const cartItem of cart.items) {
      const orderItem = await buildOrderItem(cartItem, session)

      if (orderItem) {
        orderItems.push(orderItem)
        subtotalPaise = subtotalPaise + orderItem.lineTotalPaise
      }
    }

    if (orderItems.length === 0) {
      throw new ApiError(400, 'The items in your cart are no longer available')
    }

    const newOrder = {
      orderNumber: generateOrderNumber(),
      user: userId,
      items: orderItems,
      shippingAddress: copyShippingAddress(address),
      subtotalPaise,
      shippingFeePaise: SHIPPING_FEE_PAISE,
      estimatedDeliveryAt: getEstimatedDeliveryAt(),
      totalPaise: subtotalPaise + SHIPPING_FEE_PAISE,
      orderStatus: 'pending',
      paymentStatus: 'pending'
    }

    // create() needs a list when we pass a session
    const [order] = await Order.create([newOrder], { session })

    // Empty the cart
    cart.items = []
    await cart.save({ session })

    return serializeOrder(order)
  })
}

export const getMyOrders = async ({ userId, page = 1, limit = 10 }) => {
  const [orders, totalOrders] = await Promise.all([
    Order.find({ user: userId })
      .sort({ createdAt: -1, _id: -1 }) // newest first
      .skip(getSkip(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments({ user: userId })
  ])

  return {
    orders: orders.map(order => serializeOrder(order)),
    pagination: getPagination(page, limit, totalOrders)
  }
}

export const getOrderById = async ({ userId, orderId }) => {
  const order = await Order.findOne({ _id: orderId, user: userId }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  return serializeOrder(order)
}

export const cancelOrder = async ({ userId, orderId }) => {
  const session = await mongoose.startSession()

  return runInTransaction(session, async () => {
    const order = await Order.findOne({ _id: orderId, user: userId }).session(session)

    if (!order) {
      throw new ApiError(404, 'Order not found')
    }

    if (
      !CANCELLABLE_STATUSES.includes(order.orderStatus) ||
      order.items.some(item => SENT_STAGES.includes(item.sellerStatus))
    ) {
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
    await cancelAssignment(order, session)

    return serializeOrder(order)
  })
}

// ---------- Seller orders ----------

// The steps of an order, in order. Each store moves its own items along them.
const STAGES = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered']
const SENT_STAGES = ['shipped', 'out_for_delivery', 'delivered']

// Where one item is. Older orders saved shipping and delivery on the whole order only.
const itemStage = (order, item) => {
  if (item.sellerStatus === 'cancelled') return 'cancelled'

  const own = item.sellerStatus || 'pending'
  const whole = order.orderStatus

  return SENT_STAGES.includes(whole) && STAGES.indexOf(whole) > STAGES.indexOf(own) ? whole : own
}

// The order is only as far as its slowest item. It never goes backwards.
const syncOrderStatus = order => {
  const stages = order.items
    .map(item => itemStage(order, item))
    .filter(stage => stage !== 'cancelled')

  if (stages.length === 0) {
    order.orderStatus = 'cancelled'
    return
  }

  const slowest = Math.min(...stages.map(stage => STAGES.indexOf(stage)))
  order.orderStatus = STAGES[Math.max(slowest, STAGES.indexOf(order.orderStatus))]
}

const isSellerItem = (item, sellerId) => {
  return item.seller.toString() === sellerId.toString()
}

// The order with only the items of this seller
const sellerScopedOrder = (order, sellerId) => {
  const orderData = serializeOrder(order)
  const sellerItems = orderData.items.filter(item => isSellerItem(item, sellerId))

  return { ...orderData, items: sellerItems }
}

// Gives each item a photo: the first one of the ordered variant,
// or the product's first photo when the variant has none
const addItemImages = async orders => {
  const items = orders.flatMap(order => order.items)
  const productIds = items.map(item => item.product).filter(Boolean)

  const [variants, products] = await Promise.all([
    Variant.find({ productId: mongoose.trusted({ $in: productIds }) }).select('productId variantName images').lean(),
    Product.find({ _id: mongoose.trusted({ $in: productIds }) }).select('images').lean()
  ])
  // Some orders saved only the variant's name ("Midnight/14"), so it is matched by name too
  const nameKey = (productId, name) => `${productId}|${String(name).toLowerCase()}`
  const variantImages = new Map()
  for (const variant of variants) {
    const url = variant.images?.[0]?.url
    variantImages.set(String(variant._id), url)
    variantImages.set(nameKey(variant.productId, variant.variantName), url)
  }
  const productImages = new Map(products.map(product => [String(product._id), product.images?.[0]?.url]))

  return orders.map(order => ({
    ...order,
    items: order.items.map(item => ({
      ...item,
      image:
        variantImages.get(String(item.variantId)) ||
        variantImages.get(nameKey(item.product, item.name)) ||
        productImages.get(String(item.product)) ||
        null
    }))
  }))
}

export const getOrdersBySeller = async ({ sellerid, page = 1, limit = 10, search }) => {
  const filter = { 'items.seller': sellerid }

  // Order number, customer name, or the name of one of this seller's own items
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { orderNumber: pattern },
      { 'shippingAddress.fullName': pattern },
      { items: mongoose.trusted({ $elemMatch: { seller: sellerid, productName: pattern } }) }
    ]
  }

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments(filter)
  ])

  return {
    orders: await addItemImages(orders.map(order => sellerScopedOrder(order, sellerid))),
    pagination: getPagination(page, limit, totalOrders)
  }
}

// Everything the store needs about one order: its own items with photos,
// the customer, and whether it can still be cancelled
export const getOrderByIdForSeller = async ({ sellerid, orderid }) => {
  const order = await Order.findOne({ _id: orderid, 'items.seller': sellerid }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  const [scoped] = await addItemImages([sellerScopedOrder(order, sellerid)])
  const customer = await User.findById(order.user).select('name email createdAt').lean()

  return {
    ...scoped,
    customer,
    otherStoreItems: order.items.length - scoped.items.length,
    canCancel:
      !['cancelled', 'returned'].includes(order.orderStatus) &&
      scoped.items.some(item => CANCELLABLE_STATUSES.includes(itemStage(order, item)))
  }
}

// A store cancels its own items. Other stores' items in the same order stay.
export const cancelOrderBySeller = async ({ sellerid, orderid, reason }) => {
  const session = await mongoose.startSession()

  return runInTransaction(session, async () => {
    const order = await Order.findOne({ _id: orderid, 'items.seller': sellerid }).session(session)

    if (!order) {
      throw new ApiError(404, 'Order not found')
    }

    if (['cancelled', 'returned'].includes(order.orderStatus)) {
      throw new ApiError(409, `This order is ${order.orderStatus}`)
    }

    const items = order.items.filter(
      item => isSellerItem(item, sellerid) && item.sellerStatus !== 'cancelled'
    )

    if (items.length === 0) {
      throw new ApiError(409, 'These items are already cancelled')
    }

    if (items.some(item => !CANCELLABLE_STATUSES.includes(itemStage(order, item)))) {
      throw new ApiError(409, 'These items are already sent and cannot be cancelled')
    }

    for (const item of items) {
      if (item.trackInventory) {
        await restoreStock(item, session)
      }

      item.sellerStatus = 'cancelled'
      item.cancelReason = reason
      item.cancelledAt = new Date()
    }

    syncOrderStatus(order)

    if (order.orderStatus !== 'cancelled') {
      // The customer no longer pays for the cancelled items
      const removed = items.reduce((sum, item) => sum + item.lineTotalPaise, 0)
      order.subtotalPaise -= removed
      order.totalPaise -= removed
    }

    await order.save({ session })

    if (order.orderStatus === 'cancelled') {
      await cancelAssignment(order, session)
    } else if (['processing', 'shipped'].includes(order.orderStatus)) {
      await ensureOpenDeliveryAssignment(order, session, { sellerId: sellerid })
      await updateAssignmentItems(order, session)
    }

    return sellerScopedOrder(order, sellerid)
  })
}

// Moves all of the seller's items from expectedStatus to nextStatus
const updateSellerOrderStatus = async ({ sellerid, orderid, expectedStatus, nextStatus }) => {
  const session = await mongoose.startSession()

  try {
    let updatedOrder

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderid,
        'items.seller': sellerid
      }).session(session)

      if (!order) {
        throw new ApiError(404, 'Order not found')
      }

      // A finished order cannot be moved forward
      if (['cancelled', 'returned', 'delivered'].includes(order.orderStatus)) {
        throw new ApiError(409, `This order is ${order.orderStatus}`)
      }

      const sellerItems = order.items.filter(item => isSellerItem(item, sellerid))

      for (const item of sellerItems) {
        if (item.sellerStatus !== expectedStatus) {
          throw new ApiError(
            409,
            `Seller items must be ${expectedStatus} before they can be ${nextStatus}`
          )
        }
      }

      for (const item of sellerItems) {
        item.sellerStatus = nextStatus
      }

      syncOrderStatus(order)

      await order.save({ session })

      // When every store has its label, riders near the seller store are offered the job
      if (order.orderStatus === 'processing' && nextStatus === 'processing') {
        await ensureOpenDeliveryAssignment(order, session, { sellerId: sellerid })
      }

      updatedOrder = order
    })

    return sellerScopedOrder(updatedOrder, sellerid)
  } finally {
    await session.endSession()
  }
}

export const confirmOrderBySeller = async ({ sellerid, orderid }) => {
  return updateSellerOrderStatus({
    sellerid,
    orderid,
    expectedStatus: 'pending',
    nextStatus: 'confirmed'
  })
}

export const processOrderBySeller = async ({ sellerid, orderid }) => {
  return updateSellerOrderStatus({
    sellerid,
    orderid,
    expectedStatus: 'confirmed',
    nextStatus: 'processing'
  })
}

// ---------- Delivery partner (scan label) ----------

const deliveryScanPayload = (order, { partner = null, assignment = null } = {}) => {
  const data = serializeOrder(order)
  const status = data.orderStatus
  // Ready for a rider only when every store has sent its items
  const shipped = SENT_STAGES.includes(status)

  const mine =
    assignment &&
    partner &&
    assignment.acceptedBy &&
    String(assignment.acceptedBy) === String(partner._id)

  const openForMe =
    assignment?.status === 'open' &&
    partner &&
    partnerMatchesLocation(partner, {
      cityNorm: String(assignment.cityNorm || ''),
      stateNorm: String(assignment.stateNorm || ''),
      countryNorm: String(assignment.countryNorm || '')
    })

  // Street and phone are only for the rider who has the job, or may still take it
  const { fullName, city, state, country } = data.shippingAddress
  const seesContact = Boolean(mine || openForMe)

  return {
    ...data,
    user: undefined,
    shippingAddress: seesContact ? data.shippingAddress : { fullName, city, state, country },
    contactHidden: !seesContact,
    isShipped: shipped,
    canAcceptAssignment: Boolean(openForMe),
    canMarkShipped: status === 'processing' && Boolean(mine),
    assignmentId: assignment?._id ? String(assignment._id) : null,
    assignmentStatus: assignment?.status || null,
    isMyAssignment: Boolean(mine),
    canStartDelivery: status === 'shipped' && Boolean(mine),
    canMarkDelivered: status === 'out_for_delivery' && Boolean(mine),
    isDelivered: status === 'delivered',
    isCancelled: status === 'cancelled' || status === 'returned'
  }
}

// Used after scanning the label's barcode. It holds the middle number of the
// order number; a typed code may also be the full order number.
export const findOrderIdByNumber = async code => {
  const filter = /^\d+$/.test(code)
    ? { orderNumber: mongoose.trusted({ $regex: `^MH-${code}-` }) }
    : { orderNumber: code }
  const orders = await Order.find(filter).select('_id').limit(2).lean()

  if (orders.length === 0) {
    throw new ApiError(404, 'No order has this barcode')
  }

  // Two orders made in the same millisecond: the full number tells them apart
  if (orders.length > 1) {
    throw new ApiError(409, 'Type the full order number printed under the barcode')
  }

  return String(orders[0]._id)
}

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
    assignment = await ensureOpenDeliveryAssignment(order)
  }

  return deliveryScanPayload(order, { partner, assignment })
}

export const advanceOrderByDelivery = async ({ orderId, nextStatus, partner }) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  // What the order must be before the rider can move it on
  const steps = {
    shipped: ['processing', 'This order is not waiting to be shipped'],
    out_for_delivery: ['shipped', 'Scan the label and mark this order as shipped first'],
    delivered: ['out_for_delivery', 'Order must be out for delivery before it can be marked delivered']
  }

  if (!steps[nextStatus]) {
    throw new ApiError(400, 'Invalid delivery status')
  }

  const accepted = await requireAcceptedAssignment(partner, orderId)
  const [expectedStatus, wrongStatusMessage] = steps[nextStatus]

  const session = await mongoose.startSession()

  try {
    let updated = null
    let assignment = null

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session)

      if (!order) {
        throw new ApiError(404, 'Order not found')
      }

      if (order.orderStatus !== expectedStatus) {
        throw new ApiError(409, wrongStatusMessage)
      }

      for (const item of order.items) {
        if (item.sellerStatus !== 'cancelled') {
          item.sellerStatus = nextStatus
        }
      }

      syncOrderStatus(order)
      await order.save({ session })
      // Shipping leaves the job itself unchanged, so keep the accepted one
      assignment = (await syncAssignmentWithOrderStatus(order, nextStatus, session)) || accepted
      updated = order
    })

    return deliveryScanPayload(updated.toObject({ flattenMaps: true }), {
      partner,
      assignment
    })
  } finally {
    await session.endSession()
  }
}

// ---------- Admin ----------

export const getAllOrders = async ({ page = 1, limit = 10 }) => {
  const [orders, totalOrders] = await Promise.all([
    Order.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments()
  ])

  return {
    orders: orders.map(order => serializeOrder(order)),
    pagination: getPagination(page, limit, totalOrders)
  }
}

// ---------- Admin orders dashboard ----------

// '2026-01-31' -> midnight at the start of that day (UTC)
const dayStart = date => {
  return new Date(`${date}T00:00:00.000Z`)
}

const dayAfter = date => {
  return new Date(dayStart(date).getTime() + 24 * 60 * 60 * 1000)
}

const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Each list below is one report. $group adds up, $project picks the fields.
const summaryReport = [
  {
    $group: {
      _id: null,
      orders: { $sum: 1 },
      valuePaise: { $sum: '$totalPaise' },
      // add the total only when the order is paid
      paidPaise: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalPaise', 0] } },
      items: {
        $sum: {
          $sum: {
            $map: {
              input: '$items',
              as: 'item',
              in: { $cond: [{ $eq: ['$$item.sellerStatus', 'cancelled'] }, 0, '$$item.quantity'] }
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

const dailyReport = [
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

const paymentReport = [
  { $group: { _id: '$paymentStatus', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
  { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
]

// The 6 cities with the most orders
const cityReport = [
  { $group: { _id: '$shippingAddress.city', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
  { $sort: { orders: -1, _id: 1 } },
  { $limit: 6 },
  { $project: { _id: 0, city: '$_id', orders: 1, valuePaise: 1 } }
]

// The 6 stores that sold the most
const sellerReport = [
  { $unwind: '$items' }, // one row for every item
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
  // $lookup gets the store name from the sellers collection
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

const statusReport = [
  { $group: { _id: '$orderStatus', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
  { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
]

// The database filter for the chosen dates, payment status and search text
const buildOverviewFilter = ({ startDate, endDate, paymentStatus, search }) => {
  const filter = {}

  if (startDate && endDate) {
    filter.createdAt = mongoose.trusted({ $gte: dayStart(startDate), $lt: dayAfter(endDate) })
  }

  if (paymentStatus) {
    filter.paymentStatus = paymentStatus
  }

  if (search) {
    filter.orderNumber = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' })
  }

  return filter
}

export const getAdminOrderOverview = async ({
  startDate,
  endDate,
  status,
  paymentStatus,
  search,
  page = 1,
  limit = 10
}) => {
  // The status counts ignore the status filter, so every status stays visible
  const anyStatusFilter = buildOverviewFilter({ startDate, endDate, paymentStatus, search })
  const filter = { ...anyStatusFilter }

  if (status) {
    filter.orderStatus = status
  }

  const [overview, statuses, orders] = await Promise.all([
    Order.aggregate([
      { $match: filter },
      {
        $facet: {
          summary: summaryReport,
          daily: dailyReport,
          payments: paymentReport,
          cities: cityReport,
          sellers: sellerReport,
          total: [{ $count: 'count' }]
        }
      }
    ]),
    Order.aggregate([{ $match: anyStatusFilter }, ...statusReport]),
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .populate('user', 'name email')
      .lean()
  ])

  const reports = overview[0] || {}

  // Used when no order matches
  let summary = { orders: 0, valuePaise: 0, paidPaise: 0, items: 0, customers: 0, averagePaise: 0 }

  if (reports.summary && reports.summary[0]) {
    summary = reports.summary[0]
  }

  let totalOrders = 0

  if (reports.total && reports.total[0]) {
    totalOrders = reports.total[0].count
  }

  return {
    summary,
    daily: reports.daily || [],
    statuses,
    payments: reports.payments || [],
    cities: reports.cities || [],
    sellers: reports.sellers || [],
    orders: orders.map(order => serializeOrder(order)),
    pagination: getPagination(page, limit, totalOrders)
  }
}

// Makes a shipping label (PDF) for one store's part of an order
export const downloadLabel = async ({ sellerid, orderid }) => {
  const order = await Order.findOne({ _id: orderid, 'items.seller': sellerid }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  const items = order.items.filter(
    item => String(item.seller) === String(sellerid) && item.sellerStatus !== 'cancelled'
  )

  if (['cancelled', 'returned'].includes(order.orderStatus) || items.length === 0) {
    throw new ApiError(409, 'Cancelled items do not need a label')
  }

  // As often as needed, from Confirmed until the parcel goes out for delivery
  if (items.some(item => itemStage(order, item) === 'pending')) {
    throw new ApiError(409, 'Confirm the order before downloading the label')
  }

  if (items.some(item => ['out_for_delivery', 'delivered'].includes(itemStage(order, item)))) {
    throw new ApiError(409, 'This parcel has already left, so the label is closed')
  }

  const [withImages] = await addItemImages([{ ...order, items }])
  const pdf = await createLabelPdf({
    order,
    items: withImages.items,
    wholeOrder: order.items.every(item => String(item.seller) === String(sellerid))
  })

  return { fileName: `label-${order.orderNumber}.pdf`, pdf }
}
