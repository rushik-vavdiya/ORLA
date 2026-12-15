import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Review from './review.model.js'

const throwNotFound = () => {
  throw new ApiError(404, 'Review not found')
}

export const createReview = async ({
  userId,
  rating,
  message,
  images = [],
  video = ''
}) => {
  return Review.create({ userId, rating, message, images, video })
}

// Reviews saved before the isHidden field existed do not have it, so match "not hidden"
const NOT_HIDDEN = { isHidden: mongoose.trusted({ $ne: true }) }

// Public list: hidden reviews are left out
export const getReviews = async () => {
  return Review.find(NOT_HIDDEN)
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean()
}

// The signed-in user's own reviews, hidden ones too, so they can manage them
export const getReviewsByUser = async userId => {
  return Review.find({ userId }).sort({ createdAt: -1 }).lean()
}

// Admin list: every review, hidden or not
export const getAllReviewsForAdmin = async () => {
  return Review.find()
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean()
}

// Admin: show (isHidden false) or hide (isHidden true) a review on the website
export const setReviewVisibility = async (reviewId, isHidden) => {
  const review = await Review.findByIdAndUpdate(
    reviewId,
    { $set: { isHidden } },
    { new: true }
  ).populate('userId', 'name email')

  if (!review) throwNotFound()

  return review
}

export const getReviewById = async reviewId => {
  const review = await Review.findOne({ _id: reviewId, ...NOT_HIDDEN })
    .populate('userId', 'name')
    .lean()

  if (!review) throwNotFound()

  return review
}

export const updateReview = async (reviewId, userId, updateData) => {
  // Only update the fields that were actually sent
  const updates = {}
  const fields = ['rating', 'message', 'images', 'video']

  for (const field of fields) {
    if (updateData[field] !== undefined) {
      updates[field] = updateData[field]
    }
  }

  const review = await Review.findOneAndUpdate(
    { _id: reviewId, userId },
    { $set: updates },
    { new: true, runValidators: true }
  ).populate('userId', 'name')

  if (!review) throwNotFound()

  return review
}

export const deleteReview = async (reviewId, userId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId })

  if (!review) throwNotFound()

  return review
}
