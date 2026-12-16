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

  return { ...orderData, items }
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

const isSellerItem = (item, sellerId) => {
  return item.seller.toString() === sellerId.toString()
}

// The order with only the items of this seller
const sellerScopedOrder = (order, sellerId) => {
  const orderData = serializeOrder(order)
  const sellerItems = orderData.items.filter(item => isSellerItem(item, sellerId))

  return { ...orderData, items: sellerItems }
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
    orders: orders.map(order => sellerScopedOrder(order, sellerid)),
    pagination: getPagination(page, limit, totalOrders)
  }
}

export const getOrderByIdForSeller = async ({ sellerid, orderid }) => {
  const order = await Order.findOne({ _id: orderid, 'items.seller': sellerid }).lean()

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  return sellerScopedOrder(order, sellerid)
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

      await order.save({ session })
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
