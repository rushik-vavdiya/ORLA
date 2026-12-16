import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Order from '../order/order.model.js'
import Seller from '../seller/seller.model.js'
import DeliveryAssignment from './assignment.model.js'

export const normalizePlace = value =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')

const activeItems = order =>
  (order.items || []).filter(item => item.sellerStatus !== 'cancelled')

const buildItemsSnapshot = order =>
  activeItems(order).map(item => ({
    name: item.productName || item.name || 'Item',
    productName: item.productName || item.name || 'Item',
    variant: item.name || '',
    quantity: item.quantity || 1
  }))

const locationFromSellerStore = storeAddress => {
  const city = String(storeAddress?.city || '').trim()
  const state = String(storeAddress?.state || '').trim()
  const country = String(storeAddress?.country || '').trim()

  if (!city) {
    throw new ApiError(400, 'Seller store city is required for delivery assignment')
  }

  return {
    city,
    state,
    country,
    cityNorm: normalizePlace(city),
    stateNorm: normalizePlace(state),
    countryNorm: normalizePlace(country)
  }
}

const partnerLocation = partner => ({
  cityNorm: normalizePlace(partner.city),
  stateNorm: normalizePlace(partner.address?.state || partner.state),
  countryNorm: normalizePlace(partner.address?.country || partner.country)
})

// Match delivery boy to seller store: same city, or same state, or same country
export const partnerMatchesLocation = (partner, location) => {
  const mine = partnerLocation(partner)
  if (!mine.cityNorm && !mine.stateNorm && !mine.countryNorm) return false

  if (mine.cityNorm && mine.cityNorm === location.cityNorm) return true
  if (mine.stateNorm && location.stateNorm && mine.stateNorm === location.stateNorm) return true
  if (mine.countryNorm && location.countryNorm && mine.countryNorm === location.countryNorm) {
    return true
  }

  return false
}

const locationMatchFilter = partner => {
  const mine = partnerLocation(partner)
  const clauses = []

  if (mine.cityNorm) clauses.push({ cityNorm: mine.cityNorm })
  if (mine.stateNorm) clauses.push({ stateNorm: mine.stateNorm })
  if (mine.countryNorm) clauses.push({ countryNorm: mine.countryNorm })

  if (clauses.length === 0) {
    throw new ApiError(400, 'Set your delivery city (and state/country if possible) to see jobs')
  }

  return { $or: clauses }
}

const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Prefer the seller who just acted; else first active line item's seller with a store city
const resolveSellerForAssignment = async (order, preferredSellerId = null) => {
  const ids = []

  if (preferredSellerId) ids.push(String(preferredSellerId))

  for (const item of activeItems(order)) {
    const id = String(item.seller)
    if (!ids.includes(id)) ids.push(id)
  }

  for (const id of ids) {
    if (!mongoose.isValidObjectId(id)) continue

    const seller = await Seller.findById(id).select('storeName storeAddress').lean()
    if (seller?.storeAddress?.city) return seller
  }

  return null
}

export const serializeAssignment = doc => {
  const data = typeof doc.toObject === 'function' ? doc.toObject({ flattenMaps: true }) : { ...doc }
  const address = data.shippingAddress || {}

  const uiStatus =
    data.status === 'open'
      ? 'open'
      : data.status === 'accepted'
        ? 'assigned'
        : data.status

  return {
    id: String(data._id),
    orderId: String(data.order),
    orderNumber: data.orderNumber,
    status: uiStatus,
    orderStatus: data.orderStatus || null,
    assignmentStatus: data.status,
    offeredAt: data.createdAt,
    assignedAt: data.acceptedAt || data.createdAt,
    deliveredAt: data.deliveredAt || null,
    estimatedDeliveryAt: data.estimatedDeliveryAt,
    packageCount: data.packageCount || 1,
    totalPaise: data.totalPaise || 0,
    codPaise: data.codPaise || 0,
    customer: {
      name: address.fullName || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || ''
    },
    seller: {
      id: data.seller ? String(data.seller) : null,
      storeName: data.sellerStoreName || '',
      city: data.city || '',
      state: data.state || '',
      country: data.country || ''
    },
    items: (data.items || []).map(item => ({
      name: item.productName || item.name,
      variant: item.variant || '',
      quantity: item.quantity || 1
    })),
    notes: '',
    acceptedBy: data.acceptedBy ? String(data.acceptedBy) : null,
    // Pickup match location (seller store)
    location: {
      city: data.city,
      state: data.state,
      country: data.country
    }
  }
}

// Riders can take a job once every store has downloaded its label
const DELIVERABLE_STATUSES = ['processing', 'shipped']

export const ensureOpenDeliveryAssignment = async (order, session = null, { sellerId = null } = {}) => {
  if (!order || !DELIVERABLE_STATUSES.includes(order.orderStatus)) return null

  const seller = await resolveSellerForAssignment(order, sellerId)

  if (!seller) {
    throw new ApiError(
      400,
      'Seller store address (city) is required before a delivery assignment can open'
    )
  }

  const location = locationFromSellerStore(seller.storeAddress)
  const items = buildItemsSnapshot(order)
  const packageCount = items.reduce((sum, item) => sum + (item.quantity || 0), 0)

  const payload = {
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
    packageCount: packageCount || 1,
    totalPaise: order.totalPaise || 0,
    codPaise: 0,
    shippingAddress: order.shippingAddress,
    items
  }

  const existing = await DeliveryAssignment.findOne({ order: order._id }).session(session)

  if (existing) {
    // Re-open only if it was cancelled and the order is ready again
    if (existing.status === 'cancelled') {
      existing.set({
        ...payload,
        status: 'open'
      })
      if (session) await existing.save({ session })
      else await existing.save()
      return existing
    }

    // Keep seller match location fresh on existing open jobs
    if (existing.status === 'open') {
      existing.set({
        seller: seller._id,
        sellerStoreName: seller.storeName || '',
        ...location,
        shippingAddress: order.shippingAddress,
        items,
        packageCount: packageCount || 1,
        totalPaise: order.totalPaise || 0,
        estimatedDeliveryAt: order.estimatedDeliveryAt || existing.estimatedDeliveryAt
      })
      if (session) await existing.save({ session })
      else await existing.save()
    }

    return existing
  }

  if (session) {
    const [created] = await DeliveryAssignment.create([payload], { session })
    return created
  }

  return DeliveryAssignment.create(payload)
}

export const listAvailableAssignments = async partner => {
  const match = locationMatchFilter(partner)

  // Backfill: open jobs for ready orders whose seller store matches this rider
  const sellerArea = []
  if (partner.city) {
    sellerArea.push({ 'storeAddress.city': new RegExp(`^${escapeRegex(partner.city)}$`, 'i') })
  }
  if (partner.address?.state) {
    sellerArea.push({
      'storeAddress.state': new RegExp(`^${escapeRegex(partner.address.state)}$`, 'i')
    })
  }
  if (partner.address?.country) {
    sellerArea.push({
      'storeAddress.country': new RegExp(`^${escapeRegex(partner.address.country)}$`, 'i')
    })
  }

  if (sellerArea.length) {
    const sellers = await Seller.find({ $or: sellerArea }).select('_id').limit(100).lean()
    const sellerIds = sellers.map(row => row._id)

    const readyOrders = sellerIds.length
      ? await Order.find({
          orderStatus: mongoose.trusted({ $in: DELIVERABLE_STATUSES }),
          'items.seller': mongoose.trusted({ $in: sellerIds })
        })
          .select(
            '_id orderNumber orderStatus shippingAddress items totalPaise estimatedDeliveryAt'
          )
          .limit(50)
          .lean()
      : []

    for (const order of readyOrders) {
      try {
        const preferred = order.items?.find(
          item =>
            item.sellerStatus !== 'cancelled' &&
            sellerIds.some(id => String(id) === String(item.seller))
        )?.seller
        // Creates missing jobs and refreshes seller city/state/country on open ones
        await ensureOpenDeliveryAssignment(order, null, { sellerId: preferred })
      } catch {
        // skip sellers without a usable store city
      }
    }
  }

  const rows = await DeliveryAssignment.find({
    status: 'open',
    ...match
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()

  return rows.filter(row => partnerMatchesLocation(partner, row)).map(serializeAssignment)
}

// Adds each order's status, so the rider knows if the label still has to be scanned
const withOrderStatus = async rows => {
  const orders = await Order.find({ _id: mongoose.trusted({ $in: rows.map(row => row.order) }) })
    .select('orderStatus')
    .lean()
  const statuses = new Map(orders.map(order => [String(order._id), order.orderStatus]))

  return rows.map(row => serializeAssignment({ ...row, orderStatus: statuses.get(String(row.order)) }))
}

export const listMyAssignments = async (partner, { status } = {}) => {
  const filter = {
    acceptedBy: partner._id,
    status: mongoose.trusted({ $in: ['accepted', 'out_for_delivery', 'delivered'] })
  }

  if (status === 'active') {
    filter.status = mongoose.trusted({ $in: ['accepted', 'out_for_delivery'] })
  } else if (status === 'out_for_delivery') {
    filter.status = 'out_for_delivery'
  } else if (status === 'completed') {
    filter.status = 'delivered'
  }

  const rows = await DeliveryAssignment.find(filter).sort({ updatedAt: -1 }).limit(100).lean()
  return withOrderStatus(rows)
}

export const getAssignmentForPartner = async (partner, assignmentId) => {
  if (!mongoose.isValidObjectId(assignmentId)) {
    throw new ApiError(400, 'Invalid assignment ID')
  }

  const row = await DeliveryAssignment.findById(assignmentId).lean()

  if (!row) {
    throw new ApiError(404, 'Assignment not found')
  }

  if (row.status === 'open') {
    if (!partnerMatchesLocation(partner, row)) {
      throw new ApiError(403, 'This job is outside your coverage area (seller location)')
    }
    return serializeAssignment(row)
  }

  if (String(row.acceptedBy) !== String(partner._id)) {
    throw new ApiError(403, 'This assignment belongs to another delivery partner')
  }

  const [assignment] = await withOrderStatus([row])
  return assignment
}

export const acceptAssignment = async (partner, assignmentId) => {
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

  if (!partnerMatchesLocation(partner, current)) {
    throw new ApiError(403, 'This job is outside your coverage area (seller location)')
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

  const [assignment] = await withOrderStatus([accepted.toObject({ flattenMaps: true })])
  return assignment
}

export const acceptAssignmentByOrderId = async (partner, orderId) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  let row = await DeliveryAssignment.findOne({ order: orderId })

  if (!row) {
    const order = await Order.findById(orderId)
    if (!order) throw new ApiError(404, 'Order not found')
    row = await ensureOpenDeliveryAssignment(order)
    if (!row) throw new ApiError(409, 'Order is not ready for delivery assignment')
  }

  return acceptAssignment(partner, row._id)
}

export const requireAcceptedAssignment = async (partner, orderId) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new ApiError(400, 'Invalid order ID')
  }

  const row = await DeliveryAssignment.findOne({ order: orderId })

  if (!row) {
    throw new ApiError(409, 'No delivery assignment for this order yet')
  }

  if (row.status === 'open') {
    throw new ApiError(409, 'Accept this delivery assignment before updating status')
  }

  if (String(row.acceptedBy) !== String(partner._id)) {
    throw new ApiError(403, 'Another delivery partner already accepted this order')
  }

  return row
}

export const syncAssignmentWithOrderStatus = async (order, nextStatus, session = null) => {
  const map = {
    out_for_delivery: 'out_for_delivery',
    delivered: 'delivered',
    cancelled: 'cancelled',
    returned: 'cancelled'
  }

  const assignmentStatus = map[nextStatus]
  if (!assignmentStatus) return null

  const patch = { status: assignmentStatus }
  if (assignmentStatus === 'delivered') patch.deliveredAt = new Date()

  return DeliveryAssignment.findOneAndUpdate(
    {
      order: order._id,
      status: mongoose.trusted({ $in: ['accepted', 'out_for_delivery'] })
    },
    { $set: patch },
    { returnDocument: 'after', session }
  )
}

export const cancelAssignment = (order, session) =>
  DeliveryAssignment.updateOne(
    { order: order._id, status: mongoose.trusted({ $in: ['open', 'accepted'] }) },
    { $set: { status: 'cancelled' } },
    { session }
  )

export const updateAssignmentItems = (order, session) => {
  const items = buildItemsSnapshot(order)
  const packageCount = items.reduce((sum, item) => sum + (item.quantity || 0), 0)

  return DeliveryAssignment.updateOne(
    { order: order._id },
    { $set: { items, packageCount, totalPaise: order.totalPaise } },
    { session }
  )
}
