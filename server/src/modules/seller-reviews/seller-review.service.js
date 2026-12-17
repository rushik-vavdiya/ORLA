/**
 * Business logic for seller (store) reviews — no media, one review per user per store.
 */
import mongoose from 'mongoose'
import User from '../user/user.model.js'
import { ApiError } from '../../utils/ApiError.js'
import Seller from '../seller/seller.model.js'
import SellerReview from './seller-review.model.js'

const VISIBLE_REVIEWS = { isHidden: mongoose.trusted({ $ne: true }) }

const assertValidObjectId = (id, label) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} ID`)
  }
}

const createSearchPattern = searchText => {
  const escaped = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(escaped, 'i')
}

const buildReviewPagination = (page, limit, totalReviews) => ({
  page,
  limit,
  totalReviews,
  totalPages: Math.ceil(totalReviews / limit),
  hasNextPage: page * limit < totalReviews,
  hasPrevPage: page > 1
})

/** Only approved sellers can be reviewed or shown on the storefront */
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
  assertValidObjectId(sellerId, 'seller')

  const summaryRows = await SellerReview.aggregate([
    { $match: { sellerId: new mongoose.Types.ObjectId(sellerId), ...VISIBLE_REVIEWS } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ])

  const summaryRow = summaryRows[0]

  if (!summaryRow) {
    return { averageRating: 0, reviewCount: 0 }
  }

  return {
    averageRating: Number(summaryRow.averageRating.toFixed(1)),
    reviewCount: summaryRow.reviewCount
  }
}

export const getSellerReviews = async sellerId => {
  assertValidObjectId(sellerId, 'seller')
  const seller = await requireApprovedSeller(sellerId)

  const [reviews, summary] = await Promise.all([
    SellerReview.find({ sellerId: seller._id, ...VISIBLE_REVIEWS })
      .populate('userId', 'name profileImage')
      .sort({ createdAt: -1, _id: -1 })
      .lean(),
    getSellerReviewSummary(seller._id)
  ])

  return { reviews, summary }
}

export const getSellerManagedReviews = async ({ sellerId, page = 1, limit = 10, search }) => {
  const filter = { sellerId }

  if (search) {
    const pattern = createSearchPattern(search)
    const matchedUsers = await User.find({ name: pattern }).distinct('_id')

    filter.$or = [
      { headline: pattern },
      { comment: pattern },
      { userId: mongoose.trusted({ $in: matchedUsers }) }
    ]
  }

  const [reviews, totalReviews] = await Promise.all([
    SellerReview.find(filter)
      .populate('userId', 'name profileImage')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SellerReview.countDocuments(filter)
  ])

  return {
    reviews,
    pagination: buildReviewPagination(page, limit, totalReviews)
  }
}

export const setSellerReviewVisibility = async ({ reviewId, sellerId, isHidden }) => {
  const review = await SellerReview.findOneAndUpdate(
    { _id: reviewId, sellerId },
    { $set: { isHidden } },
    { new: true, runValidators: true }
  ).populate('userId', 'name profileImage')

  if (!review) {
    throw new ApiError(404, 'Store review not found')
  }

  return review
}

export const getMySellerReview = async ({ sellerId, userId }) => {
  assertValidObjectId(sellerId, 'seller')
  await requireApprovedSeller(sellerId)

  return SellerReview.findOne({ sellerId, userId })
    .populate('userId', 'name profileImage')
    .lean()
}

export const createSellerReview = async ({ sellerId, userId, rating, headline, comment }) => {
  assertValidObjectId(sellerId, 'seller')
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
    return review.populate('userId', 'name profileImage')
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this store')
    }
    throw error
  }
}

export const updateSellerReview = async (reviewId, userId, update) => {
  assertValidObjectId(reviewId, 'review')

  const review = await SellerReview.findOne({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }

  Object.assign(review, update)
  await review.save()

  return review.populate('userId', 'name profileImage')
}

export const deleteSellerReview = async (reviewId, userId) => {
  assertValidObjectId(reviewId, 'review')

  const review = await SellerReview.findOneAndDelete({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Seller review not found')
  }
}