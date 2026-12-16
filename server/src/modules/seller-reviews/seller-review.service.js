import mongoose from 'mongoose'
import User from '../user/user.model.js'
import { ApiError } from '../../utils/ApiError.js'
import Seller from '../seller/seller.model.js'
import SellerReview from './seller-review.model.js'

const VISIBLE_REVIEWS = { isHidden: mongoose.trusted({ $ne: true }) }

// label is 'seller' or 'review', used in the error message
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

// Average stars and number of reviews of a store
export const getSellerReviewSummary = async sellerId => {
  checkId(sellerId, 'seller')

  const rows = await SellerReview.aggregate([
    { $match: { sellerId: new mongoose.Types.ObjectId(sellerId), ...VISIBLE_REVIEWS } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ])

  const summary = rows[0]

  // No reviews yet
  if (!summary) {
    return { averageRating: 0, reviewCount: 0 }
  }

  return {
    averageRating: Number(summary.averageRating.toFixed(1)), // one decimal, like 4.3
    reviewCount: summary.reviewCount
  }
}

export const getSellerReviews = async sellerId => {
  checkId(sellerId, 'seller')
  const seller = await requireApprovedSeller(sellerId)

  // Get the reviews and the summary at the same time
  const [reviews, summary] = await Promise.all([
    SellerReview.find({ sellerId: seller._id, ...VISIBLE_REVIEWS })
      .populate('userId', 'name')
      .sort({ createdAt: -1, _id: -1 })
      .lean(),
    getSellerReviewSummary(seller._id)
  ])

  return { reviews, summary }
}

export const getSellerManagedReviews = async ({ sellerId, page = 1, limit = 10, search }) => {
  const filter = { sellerId }

  // Customer name, headline or review text
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    const matchedUsers = await User.find({ name: pattern }).distinct('_id')
    filter.$or = [
      { headline: pattern },
      { comment: pattern },
      { userId: mongoose.trusted({ $in: matchedUsers }) }
    ]
  }
  const [reviews, totalReviews] = await Promise.all([
    SellerReview.find(filter)
      .populate('userId', 'name')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SellerReview.countDocuments(filter)
  ])

  return {
    reviews,
    pagination: {
      page,
      limit,
      totalReviews,
      totalPages: Math.ceil(totalReviews / limit),
      hasNextPage: page * limit < totalReviews,
      hasPrevPage: page > 1
    }
  }
}

export const setSellerReviewVisibility = async ({ reviewId, sellerId, isHidden }) => {
  const review = await SellerReview.findOneAndUpdate(
    { _id: reviewId, sellerId },
    { $set: { isHidden } },
    { new: true, runValidators: true }
  ).populate('userId', 'name')

  if (!review) {
    throw new ApiError(404, 'Store review not found')
  }

  return review
}

export const getMySellerReview = async ({ sellerId, userId }) => {
  checkId(sellerId, 'seller')
  await requireApprovedSeller(sellerId)

  const review = await SellerReview.findOne({ sellerId: sellerId, userId: userId })
    .populate('userId', 'name')
    .lean()

  return review
}

export const createSellerReview = async ({ sellerId, userId, rating, headline, comment }) => {
  checkId(sellerId, 'seller')
  const seller = await requireApprovedSeller(sellerId)

  if (String(seller.user) === String(userId)) {
    throw new ApiError(403, 'You cannot review your own store')
  }

  let review

  try {
    review = await SellerReview.create({
      sellerId: seller._id,
      userId,
      rating,
      headline,
      comment
    })
  } catch (error) {
    // 11000 = this user already has a review for this store
    if (error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this store')
    }

    throw error
  }

  return review.populate('userId', 'name')
}

export const updateSellerReview = async (reviewId, userId, update) => {
  checkId(reviewId, 'review')

  const review = await SellerReview.findOne({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }

  // Copy the new values onto the review
  Object.assign(review, update)
  await review.save()

  return review.populate('userId', 'name')
}

export const deleteSellerReview = async (reviewId, userId) => {
  checkId(reviewId, 'review')

  const review = await SellerReview.findOneAndDelete({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }
}
