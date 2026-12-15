import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import Seller from './seller.model.js'
import { logger } from '../../config/logger.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'

// Escapes special characters so the search text is matched literally
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const checkSellerId = sellerId => {
  if (!mongoose.isValidObjectId(sellerId)) {
    throw new ApiError(400, 'Invalid seller ID')
  }
}

export const applyForSeller = async ({
  userId,
  storeName,
  description,
  storeSlug,
  sellerType,
  storeAddress
}) => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'User is not active')
  }

  if (user.role !== 'customer') {
    throw new ApiError(403, 'User is not eligible to apply for seller')
  }

  const existingSeller = await Seller.findOne({ user: userId })

  if (existingSeller) {
    throw new ApiError(409, 'User already has a seller profile')
  }

  return Seller.create({
    user: userId,
    storeName,
    description,
    storeSlug,
    sellerType,
    storeAddress,
    approvalStatus: 'pending'
  })
}

export const getSellerByUserId = async userId => {
  const seller = await Seller.findOne({ user: userId })

  if (!seller) {
    throw new ApiError(404, 'Seller profile not found')
  }

  return seller
}

const sellerFollowProjection = {
  storeName: 1,
  storeSlug: 1,
  description: 1,
  sellerType: 1,
  storeAddress: 1,
  logo: 1,
  profileImage: 1,
  followerCount: { $size: { $ifNull: ['$followers', []] } }
}

const updateSellerFollow = async ({ sellerId, userId, update }) => {
  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: 'approved' },
    update,
    { new: true }
  ).select('_id')

  if (!seller) {
    throw new ApiError(404, 'Approved store not found')
  }

  const [result] = await Seller.aggregate([
    { $match: { _id: seller._id } },
    {
      $project: {
        _id: 1,
        followerCount: { $size: { $ifNull: ['$followers', []] } }
      }
    }
  ])

  if (!result) {
    throw new ApiError(404, 'Store not found')
  }

  return result
}

export const followSeller = async ({ sellerId, userId }) => {
  checkSellerId(sellerId)

  return updateSellerFollow({
    sellerId,
    userId,
    update: { $addToSet: { followers: userId } }
  })
}

export const unfollowSeller = async ({ sellerId, userId }) => {
  checkSellerId(sellerId)

  return updateSellerFollow({
    sellerId,
    userId,
    update: { $pull: { followers: userId } }
  })
}

export const getFollowedStores = async userId =>
  Seller.aggregate([
    {
      $match: {
        followers: new mongoose.Types.ObjectId(userId),
        approvalStatus: 'approved'
      }
    },
    { $project: sellerFollowProjection },
    { $sort: { storeName: 1, _id: 1 } }
  ])

export const approveSeller = async sellerId => {
  checkSellerId(sellerId)

  const session = await mongoose.startSession()

  try {
    let approvedSeller = null

    // Both steps succeed together or none of them is saved
    await session.withTransaction(async () => {
      // Step 1: approve the seller, only if the application is pending
      approvedSeller = await Seller.findOneAndUpdate(
        { _id: sellerId, approvalStatus: 'pending' },
        { $set: { approvalStatus: 'approved' } },
        { new: true, runValidators: true, session }
      )

      if (!approvedSeller) {
        throw new ApiError(
          409,
          'Seller application does not exist or is not pending'
        )
      }

      // Step 2: make the owner a seller, only if the account
      // is active and still has the customer role
      const updatedUser = await User.findOneAndUpdate(
        { _id: approvedSeller.user, status: 'active', role: 'customer' },
        { $set: { role: 'seller' } },
        { new: true, runValidators: true, session }
      )

      if (!updatedUser) {
        throw new ApiError(
          409,
          'Seller owner is unavailable or cannot be promoted'
        )
      }
    })

    return approvedSeller
  } finally {
    await session.endSession()
  }
}

// Rejects a pending application. The owner stays a customer.
export const rejectSeller = async sellerId => {
  checkSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: 'pending' },
    { $set: { approvalStatus: 'rejected' } },
    { new: true, runValidators: true }
  )

  if (!seller) {
    throw new ApiError(409, 'Seller application does not exist or is not pending')
  }

  return seller
}

export const getPendingSellers = async () => {
  return Seller.find({ approvalStatus: 'pending' })
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()
}

export const getSellers = async ({
  page,
  limit,
  search,
  approvalStatus,
  sortBy,
  order
}) => {
  const skip = (page - 1) * limit
  const filter = {}

  if (approvalStatus) {
    filter.approvalStatus = approvalStatus
  }

  if (search) {
    filter.storeName = { $regex: escapeRegex(search), $options: 'i' }
  }

  const sort = {
    [sortBy]: order === 'asc' ? 1 : -1,
    _id: -1
  }

  const [sellers, totalSellers] = await Promise.all([
    Seller.find(filter)
      .populate('user', 'name email status')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Seller.countDocuments(filter)
  ])

  return {
    sellers,
    pagination: {
      page,
      limit,
      totalSellers,
      totalPages: Math.ceil(totalSellers / limit),
      hasNextPage: page * limit < totalSellers,
      hasPrevPage: page > 1
    }
  }
}

export const suspendSeller = async sellerId => {
  checkSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: 'approved' },
    { $set: { approvalStatus: 'suspended' } },
    { new: true, runValidators: true }
  )

  if (!seller) {
    throw new ApiError(
      409,
      'Seller does not exist or is not currently approved'
    )
  }

  return seller
}

export const getSellerDashboardStats = async () => {
  const [stats] = await Seller.aggregate([
    {
      $facet: {
        totalSellers: [{ $count: 'count' }],
        approvalStatistics: [
          { $group: { _id: '$approvalStatus', total: { $sum: 1 } } },
          { $sort: { total: -1 } }
        ],
        recentSellers: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              storeName: 1,
              sellerType: 1,
              storeAddress: 1,
              approvalStatus: 1,
              createdAt: 1
            }
          }
        ]
      }
    }
  ])

  return {
    totalSellers: stats.totalSellers[0]?.count ?? 0,
    approvalStatistics: stats.approvalStatistics,
    recentSellers: stats.recentSellers
  }
}

// Uploads a new seller image (logo or profile image) and removes the old one
const updateSellerImage = async ({ sellerId, file, field, folder, label }) => {
  if (!file?.buffer) {
    throw new ApiError(400, `${label} image is required`)
  }

  const seller = await Seller.findById(sellerId)

  if (!seller) {
    throw new ApiError(404, 'Seller not found')
  }

  const uploadedImage = await uploadToCloudinary(file.buffer, folder)
  const oldPublicId = seller[field]?.publicId

  try {
    seller[field] = uploadedImage
    await seller.save()
  } catch (error) {
    // Saving failed, so remove the image we just uploaded
    try {
      await deleteFromCloudinary(uploadedImage.publicId)
    } catch (cleanupError) {
      logger.error(
        { err: cleanupError, publicId: uploadedImage.publicId },
        'Failed to clean up uploaded seller image'
      )
    }

    throw error
  }

  // Saving worked, so remove the previous image
  if (oldPublicId) {
    try {
      await deleteFromCloudinary(oldPublicId)
    } catch (error) {
      logger.error(
        { err: error, publicId: oldPublicId },
        'Failed to delete previous seller image'
      )
    }
  }

  return seller
}

export const updateSellerLogo = ({ sellerId, file }) =>
  updateSellerImage({
    sellerId,
    file,
    field: 'logo',
    folder: 'markethub/sellers',
    label: 'Seller logo'
  })

export const updateSellerProfileImage = ({ sellerId, file }) =>
  updateSellerImage({
    sellerId,
    file,
    field: 'profileImage',
    folder: 'markethub/sellers/profile-images',
    label: 'Seller profile'
  })
