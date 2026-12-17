/**
 * Razorpay payment flows.
 *
 * RISK — keep signature verify, checkout-before-order, and capture status
 * transitions identical. Wrong changes can create unpaid orders or double charge.
 *
 * Two paths:
 * 1) Checkout: create Razorpay order from cart quote → verify → create ORLA order
 * 2) Pay existing order: create Razorpay order for orderId → verify → mark paid
 */
import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import { createOrder, getCheckoutQuote } from '../order/order.service.js'
import Order from '../order/order.model.js'
import User from '../user/user.model.js'
import {
  getRazorpay,
  getRazorpayKeyId,
  verifyPaymentSignature
} from './razorpay.client.js'
import Payment from './payment.model.js'

const getSkipCount = (page, limit) => (page - 1) * limit

const buildPagination = (page, limit, total) => ({
  currentPage: page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit))
})

const formatPayment = (doc, extra = {}) => {
  const row = doc.toObject ? doc.toObject({ flattenMaps: true }) : { ...doc }

  return {
    id: String(row._id),
    orderId: row.order ? String(row.order) : null,
    orderNumber: row.orderNumber || '',
    provider: row.provider,
    amountPaise: row.amountPaise,
    currency: row.currency,
    status: row.status,
    razorpayOrderId: row.razorpayOrderId,
    razorpayPaymentId: row.razorpayPaymentId || null,
    method: row.method || '',
    paidAt: row.paidAt || null,
    createdAt: row.createdAt,
    ...extra
  }
}

// Online checkout BEFORE the ORLA order exists: open Razorpay for the cart total
export const createCheckoutPayment = async ({ userId, addressId }) => {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new ApiError(400, 'Invalid address ID')
  }

  const quote = await getCheckoutQuote({ userId, addressId })

  // Reuse an open checkout session for the same address + amount
  const existing = await Payment.findOne({
    user: userId,
    addressId,
    order: null,
    status: 'created',
    amountPaise: quote.totalPaise
  }).sort({ createdAt: -1 })

  if (existing) {
    return {
      keyId: getRazorpayKeyId(),
      razorpayOrderId: existing.razorpayOrderId,
      amountPaise: existing.amountPaise,
      currency: existing.currency,
      addressId: String(addressId),
      paymentId: String(existing._id)
    }
  }

  const razorpay = getRazorpay()
  const razorpayOrder = await razorpay.orders.create({
    amount: quote.totalPaise,
    currency: 'INR',
    receipt: `chk_${String(userId).slice(-8)}_${Date.now().toString(36)}`.slice(0, 40),
    notes: {
      userId: String(userId),
      addressId: String(addressId),
      checkout: 'pre_order'
    }
  })

  const payment = await Payment.create({
    user: userId,
    order: null,
    orderNumber: '',
    addressId,
    provider: 'razorpay',
    amountPaise: quote.totalPaise,
    currency: 'INR',
    status: 'created',
    razorpayOrderId: razorpayOrder.id
  })

  return {
    keyId: getRazorpayKeyId(),
    razorpayOrderId: payment.razorpayOrderId,
    amountPaise: payment.amountPaise,
    currency: payment.currency,
    addressId: String(addressId),
    paymentId: String(payment._id)
  }
}

// After Razorpay success: verify signature, create the ORLA order, save the transaction
export const verifyCheckoutAndCreateOrder = async ({
  userId,
  addressId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new ApiError(400, 'Invalid address ID')
  }

  const valid = verifyPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  })

  if (!valid) {
    throw new ApiError(400, 'Invalid payment signature')
  }

  const payment = await Payment.findOne({
    user: userId,
    razorpayOrderId,
    status: 'created',
    order: null
  })

  if (!payment) {
    throw new ApiError(404, 'No open checkout payment found')
  }

  if (payment.addressId && String(payment.addressId) !== String(addressId)) {
    throw new ApiError(409, 'Address does not match this checkout payment')
  }

  let method = ''

  try {
    const razorpayPayment = await getRazorpay().payments.fetch(razorpayPaymentId)
    method = razorpayPayment?.method || ''
  } catch {
    // Method is optional display data
  }

  const session = await mongoose.startSession()
  let order = null

  try {
    await session.withTransaction(async () => {
      order = await createOrder({
        userId,
        addressId,
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        session
      })

      payment.status = 'paid'
      payment.order = order._id
      payment.orderNumber = order.orderNumber
      payment.addressId = addressId
      payment.razorpayPaymentId = razorpayPaymentId
      payment.razorpaySignature = razorpaySignature
      payment.method = method
      payment.paidAt = new Date()
      await payment.save({ session })
    })
  } finally {
    await session.endSession()
  }

  return {
    order,
    payment: formatPayment(payment)
  }
}

// Opens a Razorpay order for an unpaid ORLA order (or reuses an open one)
export const createPaymentForOrder = async ({ userId, orderId }) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const order = await Order.findById(orderId)

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  if (String(order.user) !== String(userId)) {
    throw new ApiError(403, 'This order does not belong to you')
  }

  if (order.orderStatus === 'cancelled' || order.orderStatus === 'returned') {
    throw new ApiError(409, 'This order cannot be paid')
  }

  if (order.paymentStatus === 'paid') {
    throw new ApiError(409, 'This order is already paid')
  }

  // Reuse an unfinished Razorpay order so the customer can retry checkout
  const existing = await Payment.findOne({
    order: order._id,
    user: userId,
    status: 'created'
  }).sort({ createdAt: -1 })

  if (existing) {
    return {
      keyId: getRazorpayKeyId(),
      razorpayOrderId: existing.razorpayOrderId,
      amountPaise: existing.amountPaise,
      currency: existing.currency,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      paymentId: String(existing._id)
    }
  }

  const razorpay = getRazorpay()
  const razorpayOrder = await razorpay.orders.create({
    amount: order.totalPaise,
    currency: 'INR',
    receipt: String(order._id).slice(-12),
    notes: {
      orderId: String(order._id),
      orderNumber: order.orderNumber
    }
  })

  const payment = await Payment.create({
    user: userId,
    order: order._id,
    orderNumber: order.orderNumber,
    provider: 'razorpay',
    amountPaise: order.totalPaise,
    currency: 'INR',
    status: 'created',
    razorpayOrderId: razorpayOrder.id
  })

  return {
    keyId: getRazorpayKeyId(),
    razorpayOrderId: payment.razorpayOrderId,
    amountPaise: payment.amountPaise,
    currency: payment.currency,
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    paymentId: String(payment._id)
  }
}

// Confirms Razorpay success, stores the transaction, marks the order paid
export const verifyAndCapturePayment = async ({
  userId,
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const valid = verifyPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  })

  if (!valid) {
    throw new ApiError(400, 'Invalid payment signature')
  }

  const order = await Order.findById(orderId)

  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  if (String(order.user) !== String(userId)) {
    throw new ApiError(403, 'This order does not belong to you')
  }

  // Idempotent: already paid → return the saved transaction
  if (order.paymentStatus === 'paid') {
    const paid = await Payment.findOne({
      order: order._id,
      status: 'paid'
    }).sort({ paidAt: -1 })

    if (paid) return formatPayment(paid)
  }

  const payment = await Payment.findOne({
    order: order._id,
    user: userId,
    razorpayOrderId,
    status: 'created'
  })

  if (!payment) {
    throw new ApiError(404, 'No open Razorpay payment found for this order')
  }

  let method = ''

  try {
    const razorpayPayment = await getRazorpay().payments.fetch(razorpayPaymentId)
    method = razorpayPayment?.method || ''
  } catch {
    // Method is optional display data; verification already succeeded
  }

  payment.status = 'paid'
  payment.razorpayPaymentId = razorpayPaymentId
  payment.razorpaySignature = razorpaySignature
  payment.method = method
  payment.paidAt = new Date()
  await payment.save()

  order.paymentStatus = 'paid'
  await order.save()

  // Close any other unfinished attempts for this order
  await Payment.updateMany(
    {
      order: order._id,
      status: 'created',
      _id: mongoose.trusted({ $ne: payment._id })
    },
    { $set: { status: 'failed' } }
  )

  return formatPayment(payment)
}

// Customer's own transaction history (successful + open + failed)
export const listMyPayments = async ({ userId, page = 1, limit = 20 }) => {
  const filter = { user: userId }
  const [rows, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter)
  ])

  return {
    payments: rows.map(row => formatPayment(row)),
    pagination: buildPagination(page, limit, total)
  }
}

// ----- Admin list helpers (date filters shared by paid list + overview) -----

const escapeRegex = (value) => {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** '2026-01-31' → UTC midnight at the start of that day */
const getDayStart = (date) => {
  return new Date(`${date}T00:00:00.000Z`)
}

/** Day after endDate (exclusive upper bound for ranges) */
const getDayAfter = (date) => {
  return new Date(getDayStart(date).getTime() + 24 * 60 * 60 * 1000)
}

/**
 * Builds { field: { $gte, $lt } } when both dates are set; otherwise {}.
 * Same logic for paidAt and createdAt filters.
 */
const buildInclusiveUtcDateRangeFilter = (fieldName, { startDate, endDate }) => {
  if (!(startDate && endDate)) {
    return {}
  }

  return {
    [fieldName]: mongoose.trusted({
      $gte: getDayStart(startDate),
      $lt: getDayAfter(endDate)
    })
  }
}

const buildPaidDateFilter = ({ startDate, endDate }) => {
  return buildInclusiveUtcDateRangeFilter('paidAt', { startDate, endDate })
}

const buildCreatedDateFilter = ({ startDate, endDate }) => {
  return buildInclusiveUtcDateRangeFilter('createdAt', { startDate, endDate })
}

const attachCustomers = async rows => {
  const userIds = [...new Set(rows.map(row => String(row.user)))]
  const users = await User.find({
    _id: mongoose.trusted({ $in: userIds })
  })
    .select('name email')
    .lean()

  const userById = new Map(users.map(user => [String(user._id), user]))

  return rows.map(row => {
    const customer = userById.get(String(row.user))
    return formatPayment(row, {
      customerName: customer?.name || '',
      customerEmail: customer?.email || ''
    })
  })
}

// Admin: successful (paid) payments only — for the dashboard list
export const listPaidPaymentsForAdmin = async ({
  page = 1,
  limit = 20,
  startDate,
  endDate,
  search
}) => {
  const filter = {
    status: 'paid',
    ...buildPaidDateFilter({ startDate, endDate })
  }

  if (search) {
    const pattern = mongoose.trusted({
      $regex: escapeRegex(search),
      $options: 'i'
    })
    filter.$or = [
      { orderNumber: pattern },
      { razorpayPaymentId: pattern },
      { method: pattern }
    ]
  }

  const [rows, total] = await Promise.all([
    Payment.find(filter)
      .sort({ paidAt: -1, _id: -1 })
      .skip(getSkipCount(page, limit))
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter)
  ])

  return {
    payments: await attachCustomers(rows),
    pagination: buildPagination(page, limit, total)
  }
}

// Admin dashboard: KPIs + charts + paid transaction table
export const getAdminPaymentOverview = async ({
  startDate,
  endDate,
  search,
  page = 1,
  limit = 20
}) => {
  const paidFilter = {
    status: 'paid',
    ...buildPaidDateFilter({ startDate, endDate })
  }
  const createdFilter = buildCreatedDateFilter({ startDate, endDate })

  if (search) {
    const pattern = mongoose.trusted({
      $regex: escapeRegex(search),
      $options: 'i'
    })
    paidFilter.$or = [
      { orderNumber: pattern },
      { razorpayPaymentId: pattern },
      { method: pattern }
    ]
  }

  const [summaryRows, daily, methods, statuses, topCustomers, list] =
    await Promise.all([
      Payment.aggregate([
        { $match: paidFilter },
        {
          $group: {
            _id: null,
            payments: { $sum: 1 },
            valuePaise: { $sum: '$amountPaise' },
            customers: { $addToSet: '$user' }
          }
        },
        {
          $project: {
            _id: 0,
            payments: 1,
            valuePaise: 1,
            customers: { $size: '$customers' },
            averagePaise: {
              $cond: [
                { $gt: ['$payments', 0] },
                { $round: [{ $divide: ['$valuePaise', '$payments'] }, 0] },
                0
              ]
            }
          }
        }
      ]),
      Payment.aggregate([
        { $match: paidFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$paidAt' }
            },
            payments: { $sum: 1 },
            valuePaise: { $sum: '$amountPaise' }
          }
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            payments: 1,
            valuePaise: 1
          }
        }
      ]),
      Payment.aggregate([
        { $match: paidFilter },
        {
          $group: {
            _id: {
              $cond: [
                { $or: [{ $eq: ['$method', ''] }, { $eq: ['$method', null] }] },
                'other',
                '$method'
              ]
            },
            payments: { $sum: 1 },
            valuePaise: { $sum: '$amountPaise' }
          }
        },
        { $sort: { valuePaise: -1 } },
        {
          $project: {
            _id: 0,
            key: '$_id',
            payments: 1,
            valuePaise: 1
          }
        }
      ]),
      Payment.aggregate([
        { $match: createdFilter },
        {
          $group: {
            _id: '$status',
            payments: { $sum: 1 },
            valuePaise: { $sum: '$amountPaise' }
          }
        },
        {
          $project: {
            _id: 0,
            key: '$_id',
            payments: 1,
            valuePaise: 1
          }
        }
      ]),
      Payment.aggregate([
        { $match: paidFilter },
        {
          $group: {
            _id: '$user',
            payments: { $sum: 1 },
            valuePaise: { $sum: '$amountPaise' }
          }
        },
        { $sort: { valuePaise: -1 } },
        { $limit: 8 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        {
          $project: {
            _id: 0,
            userId: '$_id',
            payments: 1,
            valuePaise: 1,
            name: { $ifNull: [{ $arrayElemAt: ['$user.name', 0] }, ''] },
            email: { $ifNull: [{ $arrayElemAt: ['$user.email', 0] }, ''] }
          }
        }
      ]),
      listPaidPaymentsForAdmin({ page, limit, startDate, endDate, search })
    ])

  const summary = summaryRows[0] || {
    payments: 0,
    valuePaise: 0,
    customers: 0,
    averagePaise: 0
  }

  const pending =
    statuses.find(row => row.key === 'created')?.payments || 0
  const failed = statuses.find(row => row.key === 'failed')?.payments || 0

  return {
    summary: {
      ...summary,
      pending,
      failed
    },
    daily,
    methods,
    statuses,
    topCustomers,
    payments: list.payments,
    pagination: list.pagination
  }
}
