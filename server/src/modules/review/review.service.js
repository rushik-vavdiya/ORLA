import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Review from './review.model.js'
import {
  assertMediaLimits,
  deleteReviewMedia,
  uploadReviewFiles
} from '../upload/review-media.service.js'

const MEDIA_FOLDER = 'orla/reviews/website'

// "Not hidden". Old reviews have no isHidden field, so we cannot use isHidden: false.
const NOT_HIDDEN = { isHidden: mongoose.trusted({ $ne: true }) }

// Splits existing media into kept items and items marked for removal
const splitReviewMedia = (mediaItems, removePublicIds) => {
  const keptMedia = []
  const removedMedia = []

  for (const item of mediaItems) {
    if (removePublicIds.includes(item.publicId)) {
      removedMedia.push(item)
    } else {
      keptMedia.push(item)
    }
  }

  return { keptMedia, removedMedia }
}

// User submits a review of the website with optional media
export const createReview = async ({ userId, rating, message, files = [] }) => {
  assertMediaLimits(files)

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    const review = await Review.create({ userId, rating, message, media })

    return review
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }
}

// Website: only reviews that are not hidden
export const getReviews = async () => {
  const reviews = await Review.find(NOT_HIDDEN)
    .populate('userId', 'name profileImage')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

// The user's own reviews, hidden ones too
export const getReviewsByUser = async userId => {
  const reviews = await Review.find({ userId: userId }).sort({ createdAt: -1 }).lean()

  return reviews
}

// Admin: all reviews
export const getAllReviewsForAdmin = async () => {
  const reviews = await Review.find()
    .populate('userId', 'name email profileImage')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

// Admin: hide a review (isHidden true) or show it (isHidden false)
export const setReviewVisibility = async (reviewId, isHidden) => {
  const review = await Review.findByIdAndUpdate(
    reviewId,
    { $set: { isHidden: isHidden } },
    { new: true }
  ).populate('userId', 'name email profileImage')

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  return review
}

// One visible website review by id
export const getReviewById = async reviewId => {
  const review = await Review.findOne({ _id: reviewId, ...NOT_HIDDEN })
    .populate('userId', 'name profileImage')
    .lean()

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  return review
}

// User updates their own website review and media
export const updateReview = async (reviewId, userId, data) => {
  const { rating, message, removeMedia = [], files = [] } = data

  const review = await Review.findOne({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  const { keptMedia, removedMedia } = splitReviewMedia(review.media, removeMedia)

  assertMediaLimits(keptMedia.concat(files))

  const newMedia = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    if (rating !== undefined) review.rating = rating
    if (message !== undefined) review.message = message

    const keptAsObjects = keptMedia.map(item => item.toObject())
    review.media = keptAsObjects.concat(newMedia)

    await review.save()
  } catch (error) {
    await deleteReviewMedia(newMedia)
    throw error
  }

  await deleteReviewMedia(removedMedia)

  return review.populate('userId', 'name profileImage')
}

// User deletes their own website review
export const deleteReview = async (reviewId, userId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  await deleteReviewMedia(review.media)

  return review
}