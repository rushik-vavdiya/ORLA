import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Seller from '../seller/seller.model.js'
import SellerReview from './seller-review.model.js'

const checkId = (id, label) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} ID`)
  }
}

const requireApprovedSeller = async sellerId => {
  const seller = await Seller.findOne({
    _id: sellerId,
    approvalStatus: 'approved'
  }).select('_id user')

  if (!seller) {
    throw new ApiError(404, 'Approved store not found')
  }

  return seller
}

export const getSellerReviewSummary = async sellerId => {
  checkId(sellerId, 'seller')

  const [summary] = await SellerReview.aggregate([
    { $match: { sellerId: new mongoose.Types.ObjectId(sellerId) } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ])

  return {
    averageRating: summary ? Number(summary.averageRating.toFixed(1)) : 0,
    reviewCount: summary?.reviewCount ?? 0
  }
}

export const getSellerReviews = async sellerId => {
  checkId(sellerId, 'seller')
  const seller = await requireApprovedSeller(sellerId)

  const [reviews, summary] = await Promise.all([
    SellerReview.find({ sellerId: seller._id })
      .populate('userId', 'name')
      .sort({ createdAt: -1, _id: -1 })
      .lean(),
    getSellerReviewSummary(seller._id)
  ])

  return { reviews, summary }
}

export const getMySellerReview = async ({ sellerId, userId }) => {
  checkId(sellerId, 'seller')
  await requireApprovedSeller(sellerId)

  return SellerReview.findOne({ sellerId, userId })
    .populate('userId', 'name')
    .lean()
}

export const createSellerReview = async ({
  sellerId,
  userId,
  rating,
  headline,
  comment
}) => {
  checkId(sellerId, 'seller')
  const seller = await requireApprovedSeller(sellerId)
  if (String(seller.user) === String(userId)) {
    throw new ApiError(403, 'You cannot review your own store')
  }

  try {
    const review = await SellerReview.create({
      sellerId: seller._id,
      userId,
      rating,
      headline,
      comment
    })

    return review.populate('userId', 'name')
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this store')
    }

    throw error
  }
}

export const updateSellerReview = async (reviewId, userId, update) => {
  checkId(reviewId, 'review')
  const review = await SellerReview.findOne({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }

  Object.assign(review, update)
  await review.save()

  return review.populate('userId', 'name')
}

export const deleteSellerReview = async (reviewId, userId) => {
  checkId(reviewId, 'review')
  const review = await SellerReview.findOneAndDelete({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }
}
