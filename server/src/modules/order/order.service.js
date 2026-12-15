import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Cart from '../cart/cart.model.js'
import User from '../user/user.model.js'
import Product from '../product/product.model.js'
import Variant from '../variants/variant.model.js'
import { syncProductSummary, toBuyable } from '../variants/variant.service.js'
import { getUserAddress } from '../address/address.service.js'
import Order from './order.model.js'
import { ApiError } from '../../utils/ApiError.js'

const SHIPPING_FEE_PAISE = 10000
const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'processing']
const NAME_ATTRIBUTES = ['Color', 'Size', 'Material']

const generateOrderNumber = () => {
  const randomCode = randomBytes(8).toString('hex').toUpperCase()

  return `MH-${Date.now()}-${randomCode}`
}

const getSkip = (page, limit) => (page - 1) * limit

// Builds a name like "Black/XXL/Cotton" from the old `options` of an order item
const buildNameFromOptions = options => {
  const optionValues =
    options instanceof Map ? Object.fromEntries(options) : options || {}

  const values = NAME_ATTRIBUTES.map(attribute => {
    const match = Object.entries(optionValues).find(
      ([key, value]) => key.toLowerCase() === attribute.toLowerCase() && value
    )

    return match?.[1]
  })

  return values.filter(Boolean).join('/')
}

// Converts an order (document or plain object) into the object sent to the client
const serializeOrder = order => {
  const orderData =
    typeof order.toObject === 'function'
      ? order.toObject({ flattenMaps: true })
      : order

  const items = (orderData.items || []).map(({ options, ...item }) => ({
    ...item,
    name: item.name || buildNameFromOptions(options)
  }))

  return { ...orderData, items }
}

const copyShippingAddress = address => ({
  fullName: address.fullName,
  phone: address.phone,
  addressLine1: address.addressLine1,
  addressLine2: address.addressLine2,
  city: address.city,
  state: address.state,
  postalCode: address.postalCode,
  country: address.country
})

// Aborts the transaction (if still open) and always closes the session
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

// Takes the ordered quantity out of stock: the variant's stock, or the
// product's own stock when the product has no variants
const reduceStock = async (product, variant, quantity, session) => {
  const enoughStock = mongoose.trusted({ $gte: quantity })

  const result = variant._id
    ? await Variant.updateOne(
        { _id: variant._id, stock: enoughStock },
        { $inc: { stock: -quantity } },
        { session }
      )
    : await Product.updateOne(
        { _id: product._id, status: 'active', stockQuantity: enoughStock },
        { $inc: { stockQuantity: -quantity } },
        { session }
      )

  if (result.modifiedCount === 0) {
    throw new ApiError(409, 'Insufficient stock')
  }

  // The product keeps the total stock of its variants
  if (variant._id) await syncProductSummary(product._id, session)
}

// Puts the quantity of a cancelled order item back into stock
const restoreStock = async (item, session) => {
  const result = item.variantId
    ? await Variant.updateOne(
        { _id: item.variantId },
        { $inc: { stock: item.quantity } },
        { session }
      )
    : await Product.updateOne(
        { _id: item.product },
        { $inc: { stockQuantity: item.quantity } },
        { session }
      )

  if (result.modifiedCount === 0) {
    throw new ApiError(409, 'Unable to restore product stock')
  }

  if (item.variantId) await syncProductSummary(item.product, session)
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

    // Turn every cart item into an order item. Items the cart no longer shows
    // (product inactive or variant deleted) are skipped, never ordered.
    const orderItems = []
    let subtotalPaise = 0

    for (const cartItem of cart.items) {
      const product = await Product.findOne({
        _id: cartItem.product,
        status: 'active'
      }).session(session)

      if (!product) continue

      // What is bought: a variant, or the product itself (no variants)
      let variant

      if (cartItem.variant) {
        const variantRecord = await Variant.findOne({
          _id: cartItem.variant,
          productId: product._id
        }).session(session)

        if (!variantRecord) continue

        variant = toBuyable(variantRecord)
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

      const lineTotalPaise = variant.pricePaise * quantity
      subtotalPaise += lineTotalPaise

      orderItems.push({
        product: product._id,
        seller: product.seller,
        variantId: variant._id,
        productName: product.title,
        name: variant.name,
        sku: variant.sku,
        pricePaise: variant.pricePaise,
        quantity,
        trackInventory: variant.trackInventory,
        lineTotalPaise
      })
    }

    if (orderItems.length === 0) {
      throw new ApiError(400, 'The items in your cart are no longer available')
    }

    const [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          user: userId,
          items: orderItems,
          shippingAddress: copyShippingAddress(address),
          subtotalPaise,
          shippingFeePaise: SHIPPING_FEE_PAISE,
          totalPaise: subtotalPaise + SHIPPING_FEE_PAISE,
          orderStatus: 'pending',
          paymentStatus: 'pending'
        }
      ],
      { session }
    )

    cart.items = []
    await cart.save({ session })

    return serializeOrder(order)
  })
}

export const getMyOrders = async ({ userId, page = 1, limit = 10 }) => {
  const [orders, totalOrders] = await Promise.all([
    Order.find({ user: userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments({ user: userId })
  ])

  return {
    orders: orders.map(serializeOrder),
    pagination: {
      totalOrders,
      currentPage: page,
      limit,
      totalPages: Math.ceil(totalOrders / limit)
    }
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
    const order = await Order.findOne({ _id: orderId, user: userId }).session(
      session
    )

    if (!order) {
      throw new ApiError(404, 'Order not found')
    }

    if (!CANCELLABLE_STATUSES.includes(order.orderStatus)) {
      throw new ApiError(400, 'This order cannot be cancelled')
    }

    for (const item of order.items) {
      if (item.trackInventory) {
        await restoreStock(item, session)
      }
    }

    order.orderStatus = 'cancelled'
    await order.save({ session })

    return serializeOrder(order)
  })
}

// ---------- Seller orders ----------

const isSellerItem = (item, sellerId) =>
  item.seller.toString() === sellerId.toString()

// The order with only the items that belong to this seller
const sellerScopedOrder = (order, sellerId) => {
  const orderData = serializeOrder(order)

  return {
    ...orderData,
    items: orderData.items.filter(item => isSellerItem(item, sellerId))
  }
}

export const getOrdersBySeller = async ({ sellerid, page = 1, limit = 10 }) => {
  const filter = { 'items.seller': sellerid }

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .lean(),
    Order.countDocuments(filter)
  ])

  return {
    orders: orders.map(order => sellerScopedOrder(order, sellerid)),
    pagination: {
      currentPage: page,
      limit,
      totalOrders,
      totalPages: Math.ceil(totalOrders / limit)
    }
  }
}

export const getOrderByIdForSeller = async ({ sellerid, orderid }) => {
  const order = await Order.findOne({
    _id: orderid,
    'items.seller': sellerid
  }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  return sellerScopedOrder(order, sellerid)
}

// Moves all of the seller's items in an order from one status to the next
const updateSellerOrderStatus = async ({
  sellerid,
  orderid,
  expectedStatus,
  nextStatus
}) => {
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

      // A cancelled, returned or delivered order cannot be moved forward
      if (['cancelled', 'returned', 'delivered'].includes(order.orderStatus)) {
        throw new ApiError(409, `This order is ${order.orderStatus}`)
      }

      const sellerItems = order.items.filter(item =>
        isSellerItem(item, sellerid)
      )

      const hasWrongStatus = sellerItems.some(
        item => item.sellerStatus !== expectedStatus
      )

      if (hasWrongStatus) {
        throw new ApiError(
          409,
          `Seller items must be ${expectedStatus} before they can be ${nextStatus}`
        )
      }

      for (const item of sellerItems) {
        item.sellerStatus = nextStatus
      }

      await order.save({ session })
      updatedOrder = order
    })

    return sellerScopedOrder(updatedOrder, sellerid)
  } finally {
    await session.endSession()
  }
}

export const confirmOrderBySeller = async ({ sellerid, orderid }) =>
  updateSellerOrderStatus({
    sellerid,
    orderid,
    expectedStatus: 'pending',
    nextStatus: 'confirmed'
  })

export const processOrderBySeller = async ({ sellerid, orderid }) =>
  updateSellerOrderStatus({
    sellerid,
    orderid,
    expectedStatus: 'confirmed',
    nextStatus: 'processing'
  })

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
    orders: orders.map(serializeOrder),
    pagination: {
      currentPage: page,
      limit,
      totalOrders,
      totalPages: Math.ceil(totalOrders / limit)
    }
  }
}

// A whole-day range in UTC; both dates are optional (no dates = all time)
const dayStart = date => new Date(`${date}T00:00:00.000Z`)
const dayAfter = date => new Date(dayStart(date).getTime() + 24 * 60 * 60 * 1000)
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// One call for the admin Orders dashboard. The filters apply to the totals,
// the graphs and the table alike, so every number on the page agrees.
export const getAdminOrderOverview = async ({
  startDate,
  endDate,
  status,
  paymentStatus,
  search,
  page = 1,
  limit = 10
}) => {
  const match = {}

  if (startDate && endDate) {
    match.createdAt = mongoose.trusted({ $gte: dayStart(startDate), $lt: dayAfter(endDate) })
  }
  // The status counts ignore the status filter, so every status stays visible
  const matchAnyStatus = { ...match }
  if (status) match.orderStatus = status
  if (paymentStatus) match.paymentStatus = paymentStatus
  if (paymentStatus) matchAnyStatus.paymentStatus = paymentStatus
  if (search) {
    match.orderNumber = mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' })
    matchAnyStatus.orderNumber = match.orderNumber
  }

  const [overview, statuses, orders] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                orders: { $sum: 1 },
                valuePaise: { $sum: '$totalPaise' },
                paidPaise: {
                  $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalPaise', 0] }
                },
                items: { $sum: { $sum: '$items.quantity' } },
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
          ],
          daily: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
                orders: { $sum: 1 },
                valuePaise: { $sum: '$totalPaise' }
              }
            },
            { $sort: { _id: 1 } },
            { $project: { _id: 0, date: '$_id', orders: 1, valuePaise: 1 } }
          ],
          payments: [
            { $group: { _id: '$paymentStatus', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
            { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
          ],
          cities: [
            { $group: { _id: '$shippingAddress.city', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
            { $sort: { orders: -1, _id: 1 } },
            { $limit: 6 },
            { $project: { _id: 0, city: '$_id', orders: 1, valuePaise: 1 } }
          ],
          sellers: [
            { $unwind: '$items' },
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
          ],
          total: [{ $count: 'count' }]
        }
      }
    ]),
    Order.aggregate([
      { $match: matchAnyStatus },
      { $group: { _id: '$orderStatus', orders: { $sum: 1 }, valuePaise: { $sum: '$totalPaise' } } },
      { $project: { _id: 0, key: '$_id', orders: 1, valuePaise: 1 } }
    ]),
    Order.find(match)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit)
      .populate('user', 'name email')
      .lean()
  ])

  const facets = overview[0] || {}
  const totalOrders = facets.total?.[0]?.count ?? 0

  return {
    summary: facets.summary?.[0] || { orders: 0, valuePaise: 0, paidPaise: 0, items: 0, customers: 0, averagePaise: 0 },
    daily: facets.daily || [],
    statuses,
    payments: facets.payments || [],
    cities: facets.cities || [],
    sellers: facets.sellers || [],
    orders: orders.map(serializeOrder),
    pagination: {
      currentPage: page,
      limit,
      totalOrders,
      totalPages: Math.ceil(totalOrders / limit)
    }
  }
}
