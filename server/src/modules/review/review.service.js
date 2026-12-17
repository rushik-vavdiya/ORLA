/**
 * Business logic for website (platform) reviews.
 * Media upload/delete uses ../upload/review-media.service.js
 */
import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Review from './review.model.js'
import {
  assertMediaLimits,
  deleteReviewMedia,
  uploadReviewFiles
} from '../upload/review-media.service.js'

const MEDIA_FOLDER = 'orla/reviews/website'

// Public site: show reviews where isHidden is not true (older docs may omit isHidden)
const VISIBLE_REVIEWS = { isHidden: mongoose.trusted({ $ne: true }) }

/** Split saved media into keep vs remove by Cloudinary publicId list */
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

export const createReview = async ({ userId, rating, message, files = [] }) => {
  assertMediaLimits(files)

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    return await Review.create({ userId, rating, message, media })
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }
}

export const getReviews = async () => {
  return Review.find(VISIBLE_REVIEWS)
    .populate('userId', 'name profileImage')
    .sort({ createdAt: -1 })
    .lean()
}

export const getReviewsByUser = async userId => {
  return Review.find({ userId })
    .sort({ createdAt: -1 })
    .lean()
}

export const getAllReviewsForAdmin = async () => {
  return Review.find()
    .populate('userId', 'name email profileImage')
    .sort({ createdAt: -1 })
    .lean()
}

export const setReviewVisibility = async (reviewId, isHidden) => {
  const review = await Review.findByIdAndUpdate(
    reviewId,
    { $set: { isHidden } },
    { new: true }
  ).populate('userId', 'name email profileImage')

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  return review
}

export const getReviewById = async reviewId => {
  const review = await Review.findOne({ _id: reviewId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name profileImage')
    .lean()

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  return review
}

export const updateReview = async (reviewId, userId, data) => {
  const { rating, message, removeMedia = [], files = [] } = data

  const review = await Review.findOne({ _id: reviewId, userId })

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

export const deleteReview = async (reviewId, userId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Review not found')
  }

  await deleteReviewMedia(review.media)

  return review
}