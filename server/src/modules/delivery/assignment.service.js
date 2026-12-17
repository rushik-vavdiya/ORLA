import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Order from '../order/order.model.js'
import Seller from '../seller/seller.model.js'
import DeliveryAssignment from './assignment.model.js'
import { announceOrderById } from '../order/order.live.js'

// Lowercases and trims a place name so city/state/country can be compared.
/**
 * Delivery job assignment (same-city matching).
 *
 * RISK — area matching (city/state/country normalize), accept races,
 * and status sync with orders must stay identical.
 */
export const cleanPlace = value => {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

const READY_FOR_DELIVERY = ['processing', 'shipped']

// Returns order items that are not cancelled by the seller.
const getActiveItems = order => {
  const items = order.items || []
  const activeItems = []

  for (const item of items) {
    if (item.sellerStatus !== 'cancelled') {
      activeItems.push(item)
    }
  }

  return activeItems
}

// Builds the item list saved on a delivery assignment.
const getOrderItems = order => {
  const items = []

  for (const item of getActiveItems(order)) {
    const name = item.productName || item.name || 'Item'
    items.push({
      name,
      productName: name,
      variant: item.name || '',
      quantity: item.quantity || 1
    })
  }

  return items
}

// Reads city/state/country from the seller store for matching riders.
const getStoreLocation = storeAddress => {
  const city = String(storeAddress?.city || '').trim()
  const state = String(storeAddress?.state || '').trim()
  const country = String(storeAddress?.country || '').trim()

  if (!city) {
    throw new ApiError(
      400,
      'Seller store city is required for delivery assignment'
    )
  }

  return {
    city,
    state,
    country,
    cityNorm: cleanPlace(city),
    stateNorm: cleanPlace(state),
    countryNorm: cleanPlace(country)
  }
}

// Reads the delivery partner's coverage area (normalized).
const getPartnerArea = partner => {
  return {
    cityNorm: cleanPlace(partner.city),
    stateNorm: cleanPlace(partner.address?.state || partner.state),
    countryNorm: cleanPlace(partner.address?.country || partner.country)
  }
}

// True only when the partner's city, state AND country all match the job's store.
export const partnerInArea = (partner, location) => {
  const area = getPartnerArea(partner)

  if (!area.cityNorm || !area.stateNorm || !area.countryNorm) {
    return false
  }

  return (
    area.cityNorm === location.cityNorm &&
    area.stateNorm === location.stateNorm &&
    area.countryNorm === location.countryNorm
  )
}

// Builds a Mongo filter that needs the job's city, state AND country to match.
const getAreaFilter = partner => {
  const area = getPartnerArea(partner)

  if (!area.cityNorm || !area.stateNorm || !area.countryNorm) {
    throw new ApiError(
      400,
      'Set your delivery city, state and country to see jobs'
    )
  }

  return {
    cityNorm: area.cityNorm,
    stateNorm: area.stateNorm,
    countryNorm: area.countryNorm
  }
}

// Escapes special characters so a string is safe inside a RegExp.
const safeRegex = value => {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Finds a seller on the order who has a store city set.
const findSeller = async (order, preferredSellerId = null) => {
  const sellerIds = []

  if (preferredSellerId) {
    sellerIds.push(String(preferredSellerId))
  }

  for (const item of getActiveItems(order)) {
    const id = String(item.seller)
    if (!sellerIds.includes(id)) {
      sellerIds.push(id)
    }
  }

  for (const id of sellerIds) {
    if (!mongoose.isValidObjectId(id)) continue

    const seller = await Seller.findById(id)
      .select('storeName storeAddress')
      .lean()
    if (seller?.storeAddress?.city) {
      return seller
    }
  }

  return null
}

// Maps assignment DB status to the status string the client UI expects.
const getUiStatus = (status) => {
  if (status === 'open') {
    return 'open'
  }

  if (status === 'accepted') {
    return 'assigned'
  }

  return status
}

/** Plain object from a Mongoose doc or a lean object (same as before). */
const toAssignmentPlainObject = (doc) => {
  if (typeof doc.toObject === 'function') {
    return doc.toObject({ flattenMaps: true })
  }

  return { ...doc }
}

/** Formats assignment line items for the delivery app. */
const formatAssignmentItems = (items) => {
  const formattedItems = []

  for (const item of items || []) {
    formattedItems.push({
      name: item.productName || item.name,
      variant: item.variant || '',
      quantity: item.quantity || 1
    })
  }

  return formattedItems
}

/** Customer block on the assignment card (from shippingAddress). */
const formatAssignmentCustomer = (address) => {
  return {
    name: address.fullName || '',
    phone: address.phone || '',
    addressLine1: address.addressLine1 || '',
    addressLine2: address.addressLine2 || '',
    city: address.city || '',
    state: address.state || '',
    postalCode: address.postalCode || '',
    country: address.country || ''
  }
}

/** Seller block on the assignment card. */
const formatAssignmentSeller = (assignmentData) => {
  return {
    id: assignmentData.seller ? String(assignmentData.seller) : null,
    storeName: assignmentData.sellerStoreName || '',
    city: assignmentData.city || '',
    state: assignmentData.state || '',
    country: assignmentData.country || ''
  }
}

// Turns an assignment document into the shape the delivery app expects.
export const formatAssignment = (doc) => {
  const assignmentData = toAssignmentPlainObject(doc)
  const address = assignmentData.shippingAddress || {}
  const formattedItems = formatAssignmentItems(assignmentData.items)

  return {
    id: String(assignmentData._id),
    orderId: String(assignmentData.order),
    orderNumber: assignmentData.orderNumber,
    status: getUiStatus(assignmentData.status),
    orderStatus: assignmentData.orderStatus || null,
    assignmentStatus: assignmentData.status,
    offeredAt: assignmentData.createdAt,
    assignedAt: assignmentData.acceptedAt || assignmentData.createdAt,
    deliveredAt: assignmentData.deliveredAt || null,
    estimatedDeliveryAt: assignmentData.estimatedDeliveryAt,
    packageCount: assignmentData.packageCount || 1,
    totalPaise: assignmentData.totalPaise || 0,
    codPaise: assignmentData.codPaise || 0,
    customer: formatAssignmentCustomer(address),
    seller: formatAssignmentSeller(assignmentData),
    items: formattedItems,
    notes: '',
    acceptedBy: assignmentData.acceptedBy
      ? String(assignmentData.acceptedBy)
      : null,
    location: {
      city: assignmentData.city,
      state: assignmentData.state,
      country: assignmentData.country
    }
  }
}

// Saves a Mongoose document, with or without a session.
const saveDoc = async (doc, session) => {
  if (session) {
    await doc.save({ session })
  } else {
    await doc.save()
  }
  return doc
}

// Creates or refreshes an open delivery job for a ready order.
export const openDeliveryJob = async (
  order,
  session = null,
  { sellerId = null } = {}
) => {
  if (!order || !READY_FOR_DELIVERY.includes(order.orderStatus)) {
    return null
  }

  const seller = await findSeller(order, sellerId)

  if (!seller) {
    throw new ApiError(
      400,
      'Seller store address (city) is required before a delivery assignment can open'
    )
  }

  const location = getStoreLocation(seller.storeAddress)
  const items = getOrderItems(order)
  let packageCount = 0

  for (const item of items) {
    packageCount = packageCount + (item.quantity || 0)
  }

  if (packageCount === 0) {
    packageCount = 1
  }

  const jobData = {
    order: order._id,
    orderNumber: order.orderNumber,
    seller: seller._id,
    sellerStoreName: seller.storeName || '',
    ...location,
    status: 'open',
    acceptedBy: null,
    acceptedAt: null,
    deliveredAt: null,
    estimatedDeliveryAt: order.estimatedDeliveryAt || null,
    packageCount,
    totalPaise: order.totalPaise || 0,
    // Collect cash only for COD orders
    codPaise: order.paymentMethod === 'cod' ? order.totalPaise || 0 : 0,
    shippingAddress: order.shippingAddress,
    items
  }

  const existing = await DeliveryAssignment.findOne({
    order: order._id
  }).session(session)

  if (existing) {
    if (existing.status === 'cancelled') {
      existing.set({ ...jobData, status: 'open' })
      return saveDoc(existing, session)
    }

    if (existing.status === 'open') {
      existing.set({
        seller: seller._id,
        sellerStoreName: seller.storeName || '',
        ...location,
        shippingAddress: order.shippingAddress,
        items,
        packageCount,
        totalPaise: order.totalPaise || 0,
        estimatedDeliveryAt:
          order.estimatedDeliveryAt || existing.estimatedDeliveryAt
      })
      await saveDoc(existing, session)
    }

    return existing
  }

  if (session) {
    const [created] = await DeliveryAssignment.create([jobData], { session })
    return created
  }

  return DeliveryAssignment.create(jobData)
}

// Lists open jobs near this partner (creates missing jobs for ready orders first).
export const listOpenJobs = async partner => {
  const areaFilter = getAreaFilter(partner)

  // Find sellers whose store city, state AND country all match this partner
  const sellers = await Seller.find({
    'storeAddress.city': new RegExp(`^${safeRegex(partner.city)}$`, 'i'),
    'storeAddress.state': new RegExp(`^${safeRegex(partner.address.state)}$`, 'i'),
    'storeAddress.country': new RegExp(`^${safeRegex(partner.address.country)}$`, 'i')
  })
    .select('_id')
    .limit(100)
    .lean()

  const sellerIds = sellers.map(row => row._id)

  let readyOrders = []

  if (sellerIds.length) {
    readyOrders = await Order.find({
      orderStatus: mongoose.trusted({ $in: READY_FOR_DELIVERY }),
      'items.seller': mongoose.trusted({ $in: sellerIds })
    })
      .select(
        '_id orderNumber orderStatus shippingAddress items totalPaise estimatedDeliveryAt'
      )
      .limit(50)
      .lean()
  }

  for (const order of readyOrders) {
    try {
      let preferredSeller = null

      for (const item of order.items || []) {
        if (item.sellerStatus === 'cancelled') continue

        for (const sellerId of sellerIds) {
          if (String(sellerId) === String(item.seller)) {
            preferredSeller = item.seller
            break
          }
        }

        if (preferredSeller) break
      }

      await openDeliveryJob(order, null, { sellerId: preferredSeller })
    } catch {
      // skip sellers without a usable store city
    }
  }

  const rows = await DeliveryAssignment.find({
    status: 'open',
    ...areaFilter
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()

  const matchingJobs = []

  for (const row of rows) {
    if (partnerInArea(partner, row)) {
      matchingJobs.push(formatAssignment(row))
    }
  }

  return matchingJobs
}

// Adds each order's current status onto assignment rows for the rider UI.
const addOrderStatus = async rows => {
  const orderIds = []
  for (const row of rows) {
    orderIds.push(row.order)
  }

  const orders = await Order.find({
    _id: mongoose.trusted({ $in: orderIds })
  })
    .select('orderStatus')
    .lean()

  const statusById = new Map()
  for (const order of orders) {
    statusById.set(String(order._id), order.orderStatus)
  }

  const formatted = []
  for (const row of rows) {
    formatted.push(
      formatAssignment({
        ...row,
        orderStatus: statusById.get(String(row.order))
      })
    )
  }

  return formatted
}

// Lists jobs this partner has accepted (optionally filtered by status).
export const listMyJobs = async (partner, { status } = {}) => {
  const filter = {
    acceptedBy: partner._id,
    status: mongoose.trusted({
      $in: ['accepted', 'out_for_delivery', 'delivered']
    })
  }

  if (status === 'active') {
    filter.status = mongoose.trusted({ $in: ['accepted', 'out_for_delivery'] })
  } else if (status === 'out_for_delivery') {
    filter.status = 'out_for_delivery'
  } else if (status === 'completed') {
    filter.status = 'delivered'
  }

  const rows = await DeliveryAssignment.find(filter)
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean()
  return addOrderStatus(rows)
}

// Returns one assignment if this partner may view it.
export const getJob = async (partner, assignmentId) => {
  if (!mongoose.isValidObjectId(assignmentId)) {
    throw new ApiError(400, 'Invalid assignment ID')
  }

  const row = await DeliveryAssignment.findById(assignmentId).lean()

  if (!row) {
    throw new ApiError(404, 'Assignment not found')
  }

  if (row.status === 'open') {
    if (!partnerInArea(partner, row)) {
      throw new ApiError(
        403,
        'This job is outside your coverage area (seller location)'
      )
    }
  } else if (String(row.acceptedBy) !== String(partner._id)) {
    throw new ApiError(
      403,
      'This assignment belongs to another delivery partner'
    )
  }

  // Always attach the live order status (needed after scan → shipped)
  const [assignment] = await addOrderStatus([row])
  return assignment
}

// Lets a partner accept an open job (first come, first served).
export const acceptJob = async (partner, assignmentId) => {
  if (!mongoose.isValidObjectId(assignmentId)) {
    throw new ApiError(400, 'Invalid assignment ID')
  }

  const current = await DeliveryAssignment.findById(assignmentId).lean()

  if (!current) {
    throw new ApiError(404, 'Assignment not found')
  }

  if (current.status !== 'open') {
    throw new ApiError(409, 'Someone already accepted this delivery')
  }

  if (!partnerInArea(partner, current)) {
    throw new ApiError(
      403,
      'This job is outside your coverage area (seller location)'
    )
  }

  const accepted = await DeliveryAssignment.findOneAndUpdate(
    { _id: assignmentId, status: 'open' },
    {
      $set: {
        status: 'accepted',
        acceptedBy: partner._id,
        acceptedAt: new Date()
      }
    },
    { returnDocument: 'after' }
  )

  if (!accepted) {
    throw new ApiError(409, 'Someone already accepted this delivery')
  }

  const [assignment] = await addOrderStatus([
    accepted.toObject({ flattenMaps: true })
  ])

  // Other partners in the area lose this job, the customer and seller see who has it
  await announceOrderById(accepted.order)

  return assignment
}

// Accepts the delivery job for an order (creates it first if missing).
export const acceptJobByOrder = async (partner, orderId) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  let row = await DeliveryAssignment.findOne({ order: orderId })

  if (!row) {
    const order = await Order.findById(orderId)
    if (!order) throw new ApiError(404, 'Order not found')

    row = await openDeliveryJob(order)
    if (!row)
      throw new ApiError(409, 'Order is not ready for delivery assignment')
  }

  return acceptJob(partner, row._id)
}

// Ensures this partner already accepted the job for the order.
export const needAcceptedJob = async (partner, orderId) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const row = await DeliveryAssignment.findOne({ order: orderId })

  if (!row) {
    throw new ApiError(409, 'No delivery assignment for this order yet')
  }

  if (row.status === 'open') {
    throw new ApiError(
      409,
      'Accept this delivery assignment before updating status'
    )
  }

  if (String(row.acceptedBy) !== String(partner._id)) {
    throw new ApiError(
      403,
      'Another delivery partner already accepted this order'
    )
  }

  return row
}

// Updates the assignment status when the order status changes.
export const syncJobStatus = async (order, nextStatus, session = null) => {
  const statusMap = {
    out_for_delivery: 'out_for_delivery',
    delivered: 'delivered',
    cancelled: 'cancelled',
    returned: 'cancelled'
  }

  const newStatus = statusMap[nextStatus]
  if (!newStatus) return null

  const patch = { status: newStatus }
  if (newStatus === 'delivered') {
    patch.deliveredAt = new Date()
  }

  return DeliveryAssignment.findOneAndUpdate(
    {
      order: order._id,
      status: mongoose.trusted({ $in: ['accepted', 'out_for_delivery'] })
    },
    { $set: patch },
    { returnDocument: 'after', session }
  )
}

// Cancels an open or accepted assignment for this order.
export const cancelJob = (order, session) => {
  return DeliveryAssignment.updateOne(
    {
      order: order._id,
      status: mongoose.trusted({ $in: ['open', 'accepted'] })
    },
    { $set: { status: 'cancelled' } },
    { session }
  )
}

// Refreshes the items and package count on the assignment from the order.
export const updateJobItems = (order, session) => {
  const items = getOrderItems(order)
  let packageCount = 0

  for (const item of items) {
    packageCount = packageCount + (item.quantity || 0)
  }

  return DeliveryAssignment.updateOne(
    { order: order._id },
    { $set: { items, packageCount, totalPaise: order.totalPaise } },
    { session }
  )
}
