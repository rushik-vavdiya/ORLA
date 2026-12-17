import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import DeliveryPartner from './delivery.model.js'

// Escapes special characters so a string is safe inside a RegExp.
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Throws if the delivery partner id is not a valid Mongo ObjectId.
const assertValidDeliveryId = (deliveryId) => {
  if (!mongoose.isValidObjectId(deliveryId)) {
    throw new ApiError(400, 'Invalid delivery partner ID')
  }
}

// Submits a new delivery application, or reopens a rejected one.
export const applyForDelivery = async ({
  userId,
  fullName,
  phone,
  email,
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

  const existingApplication = await DeliveryPartner.findOne({ user: userId })

  if (existingApplication?.approvalStatus === 'rejected') {
    existingApplication.set({
      fullName,
      phone,
      email,
      vehicleType,
      vehicleNumber,
      city,
      address,
      notes,
      approvalStatus: 'pending',
      reviewedAt: null,
      resubmittedAt: new Date()
    })

    return existingApplication.save()
  }

  if (existingApplication) {
    throw new ApiError(409, 'User already has a delivery application')
  }

  return DeliveryPartner.create({
    user: userId,
    fullName,
    phone,
    email,
    vehicleType,
    vehicleNumber,
    city,
    address,
    notes,
    approvalStatus: 'pending'
  })
}

// Returns the delivery application for a user, if any.
export const getDeliveryByUserId = async (userId) => {
  return DeliveryPartner.findOne({ user: userId })
}

// Approves a pending application and sets the user role to delivery.
export const approveDelivery = async (deliveryId) => {
  assertValidDeliveryId(deliveryId)

  const session = await mongoose.startSession()

  try {
    let approvedPartner = null

    await session.withTransaction(async () => {
      approvedPartner = await DeliveryPartner.findOneAndUpdate(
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

      if (!approvedPartner) {
        throw new ApiError(409, 'Delivery application does not exist or is not pending')
      }

      const updatedUser = await User.findOneAndUpdate(
        { _id: approvedPartner.user, status: 'active', role: 'customer' },
        { $set: { role: 'delivery' } },
        { new: true, runValidators: true, session }
      )

      if (!updatedUser) {
        throw new ApiError(409, 'Applicant is unavailable or cannot be promoted')
      }
    })

    return approvedPartner
  } finally {
    await session.endSession()
  }
}

// Changes approvalStatus when the partner is currently in fromStatus.
const changeApprovalStatus = async (
  deliveryId,
  fromStatus,
  toStatus,
  errorMessage,
  extraFields = {}
) => {
  assertValidDeliveryId(deliveryId)

  const partner = await DeliveryPartner.findOneAndUpdate(
    { _id: deliveryId, approvalStatus: fromStatus },
    { $set: { approvalStatus: toStatus, ...extraFields } },
    { new: true, runValidators: true }
  )

  if (!partner) {
    throw new ApiError(409, errorMessage)
  }

  return partner
}

// Rejects a pending delivery application with a reason.
export const rejectDelivery = async (deliveryId, reason) => {
  return changeApprovalStatus(
    deliveryId,
    'pending',
    'rejected',
    'Delivery application does not exist or is not pending',
    { rejectionReason: reason, reviewedAt: new Date() }
  )
}

// Suspends an approved partner and sets their user role back to customer.
export const suspendDelivery = async (deliveryId) => {
  assertValidDeliveryId(deliveryId)

  const session = await mongoose.startSession()

  try {
    let suspendedPartner = null

    await session.withTransaction(async () => {
      suspendedPartner = await DeliveryPartner.findOneAndUpdate(
        { _id: deliveryId, approvalStatus: 'approved' },
        { $set: { approvalStatus: 'suspended', reviewedAt: new Date() } },
        { new: true, runValidators: true, session }
      )

      if (!suspendedPartner) {
        throw new ApiError(409, 'Approved delivery partner not found')
      }

      await User.findOneAndUpdate(
        { _id: suspendedPartner.user, role: 'delivery' },
        { $set: { role: 'customer' } },
        { session }
      )
    })

    return suspendedPartner
  } finally {
    await session.endSession()
  }
}

// Builds the Mongo filter for the admin partner list.
const buildPartnersFilter = ({ search, approvalStatus }) => {
  const filter = {}

  if (approvalStatus) {
    filter.approvalStatus = approvalStatus
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ fullName: pattern }, { phone: pattern }, { city: pattern }]
  }

  return filter
}

// Lists delivery partners for admin with search, filter, and pagination.
export const getDeliveryPartners = async ({
  page = 1,
  limit = 10,
  search,
  approvalStatus,
  sortBy = 'createdAt',
  order = 'desc'
}) => {
  const filter = buildPartnersFilter({ search, approvalStatus })
  const sort = { [sortBy]: order === 'asc' ? 1 : -1, _id: -1 }
  const totalPartners = await DeliveryPartner.countDocuments(filter)

  const partners = await DeliveryPartner.find(filter)
    .populate('user', 'name email status role')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean()

  return {
    partners,
    pagination: {
      page,
      limit,
      totalPartners,
      totalPages: Math.ceil(totalPartners / limit),
      hasNextPage: page * limit < totalPartners,
      hasPrevPage: page > 1
    }
  }
}

// Returns one delivery application by id for admin.
export const getDeliveryById = async (deliveryId) => {
  assertValidDeliveryId(deliveryId)

  const partner = await DeliveryPartner.findById(deliveryId)
    .populate('user', 'name email status role createdAt')
    .lean()

  if (!partner) {
    throw new ApiError(404, 'Delivery application not found')
  }

  return partner
}

// Returns counts of partners grouped by approval status.
export const getDeliveryDashboardStats = async () => {
  const approvalStatistics = await DeliveryPartner.aggregate([
    { $group: { _id: '$approvalStatus', total: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ])

  return { approvalStatistics }
}
