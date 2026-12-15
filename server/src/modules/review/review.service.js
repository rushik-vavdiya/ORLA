import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Review from './review.model.js'
import {
  assertMediaLimits,
  deleteReviewMedia,
  uploadReviewFiles
} from '../upload/review-media.service.js'

const MEDIA_FOLDER = 'orla/reviews/website'

const throwNotFound = () => {
  throw new ApiError(404, 'Review not found')
}

export const createReview = async ({ userId, rating, message, files = [] }) => {
  assertMediaLimits(files.map(({ kind }) => ({ kind })))

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    return await Review.create({ userId, rating, message, media })
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }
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

export const updateReview = async (
  reviewId,
  userId,
  { rating, message, removeMedia = [], files = [] }
) => {
  const review = await Review.findOne({ _id: reviewId, userId })

  if (!review) throwNotFound()

  // Keep the files that were not removed, then add the new ones
  const removed = review.media.filter(item => removeMedia.includes(item.publicId))
  const kept = review.media.filter(item => !removeMedia.includes(item.publicId))

  assertMediaLimits([...kept, ...files.map(({ kind }) => ({ kind }))])

  const added = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    if (rating !== undefined) review.rating = rating
    if (message !== undefined) review.message = message
    review.media = [...kept.map(item => item.toObject()), ...added]

    await review.save()
  } catch (error) {
    await deleteReviewMedia(added)
    throw error
  }

  await deleteReviewMedia(removed)

  return review.populate('userId', 'name')
}

export const deleteReview = async (reviewId, userId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId })

  if (!review) throwNotFound()

  await deleteReviewMedia(review.media)

  return review
}
