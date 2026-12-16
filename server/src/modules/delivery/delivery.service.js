import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import DeliveryPartner from './delivery.model.js'

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const checkDeliveryId = deliveryId => {
  if (!mongoose.isValidObjectId(deliveryId)) {
    throw new ApiError(400, 'Invalid delivery partner ID')
  }
}

export const applyForDelivery = async ({
  userId,
  fullName,
  phone,
  vehicleType,
  vehicleNumber,
  city,
  address,
  notes
}) => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'User is not active')
  }

  if (user.role !== 'customer') {
    throw new ApiError(403, 'User is not eligible to apply for delivery')
  }

  const existing = await DeliveryPartner.findOne({ user: userId })

  if (existing?.approvalStatus === 'rejected') {
    existing.set({
      fullName,
      phone,
      vehicleType,
      vehicleNumber,
      city,
      address,
      notes,
      approvalStatus: 'pending',
      reviewedAt: null,
      resubmittedAt: new Date()
    })

    return existing.save()
  }

  if (existing) {
    throw new ApiError(409, 'User already has a delivery application')
  }

  return DeliveryPartner.create({
    user: userId,
    fullName,
    phone,
    vehicleType,
    vehicleNumber,
    city,
    address,
    notes,
    approvalStatus: 'pending'
  })
}

export const getDeliveryByUserId = async userId => {
  return DeliveryPartner.findOne({ user: userId })
}

export const approveDelivery = async deliveryId => {
  checkDeliveryId(deliveryId)

  const session = await mongoose.startSession()

  try {
    let approved = null

    await session.withTransaction(async () => {
      approved = await DeliveryPartner.findOneAndUpdate(
        { _id: deliveryId, approvalStatus: 'pending' },
        {
          $set: {
            approvalStatus: 'approved',
            reviewedAt: new Date(),
            rejectionReason: ''
          }
        },
        { new: true, runValidators: true, session }
      )

      if (!approved) {
        throw new ApiError(409, 'Delivery application does not exist or is not pending')
      }

      const updatedUser = await User.findOneAndUpdate(
        { _id: approved.user, status: 'active', role: 'customer' },
        { $set: { role: 'delivery' } },
        { new: true, runValidators: true, session }
      )

      if (!updatedUser) {
        throw new ApiError(409, 'Applicant is unavailable or cannot be promoted')
      }
    })

    return approved
  } finally {
    await session.endSession()
  }
}

const changeApprovalStatus = async (
  deliveryId,
  fromStatus,
  toStatus,
  errorMessage,
  extra = {}
) => {
  checkDeliveryId(deliveryId)

  const partner = await DeliveryPartner.findOneAndUpdate(
    { _id: deliveryId, approvalStatus: fromStatus },
    { $set: { approvalStatus: toStatus, ...extra } },
    { new: true, runValidators: true }
  )

  if (!partner) {
    throw new ApiError(409, errorMessage)
  }

  return partner
}

export const rejectDelivery = async (deliveryId, reason) => {
  return changeApprovalStatus(
    deliveryId,
    'pending',
    'rejected',
    'Delivery application does not exist or is not pending',
    { rejectionReason: reason, reviewedAt: new Date() }
  )
}

export const suspendDelivery = async deliveryId => {
  checkDeliveryId(deliveryId)

  const session = await mongoose.startSession()

  try {
    let suspended = null

    await session.withTransaction(async () => {
      suspended = await DeliveryPartner.findOneAndUpdate(
        { _id: deliveryId, approvalStatus: 'approved' },
        { $set: { approvalStatus: 'suspended', reviewedAt: new Date() } },
        { new: true, runValidators: true, session }
      )

      if (!suspended) {
        throw new ApiError(409, 'Approved delivery partner not found')
      }

      await User.findOneAndUpdate(
        { _id: suspended.user, role: 'delivery' },
        { $set: { role: 'customer' } },
        { session }
      )
    })

    return suspended
  } finally {
    await session.endSession()
  }
}

export const getDeliveryPartners = async ({
  page = 1,
  limit = 10,
  search,
  approvalStatus,
  sortBy = 'createdAt',
  order = 'desc'
}) => {
  const filter = {}

  if (approvalStatus) filter.approvalStatus = approvalStatus

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ fullName: pattern }, { phone: pattern }, { city: pattern }]
  }

  const sort = { [sortBy]: order === 'asc' ? 1 : -1, _id: -1 }

  const [partners, total] = await Promise.all([
    DeliveryPartner.find(filter)
      .populate('user', 'name email status role')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    DeliveryPartner.countDocuments(filter)
  ])

  return {
    partners,
    pagination: {
      page,
      limit,
      totalPartners: total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1
    }
  }
}

export const getDeliveryById = async deliveryId => {
  checkDeliveryId(deliveryId)

  const partner = await DeliveryPartner.findById(deliveryId)
    .populate('user', 'name email status role createdAt')
    .lean()

  if (!partner) {
    throw new ApiError(404, 'Delivery application not found')
  }

  return partner
}

export const getDeliveryDashboardStats = async () => {
  const approvalStatistics = await DeliveryPartner.aggregate([
    { $group: { _id: '$approvalStatus', total: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ])

  return { approvalStatistics }
}
