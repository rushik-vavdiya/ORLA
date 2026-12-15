import Product from '../product/product.model.js'
import ProductReview from './product-review.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  assertMediaLimits,
  deleteReviewMedia,
  uploadReviewFiles
} from '../upload/review-media.service.js'

const MEDIA_FOLDER = 'orla/reviews/products'

const throwNotFound = () => {
  throw new ApiError(404, 'Product review not found')
}

export const createProductReview = async ({
  userId,
  productId,
  rating,
  headline,
  comment,
  files = []
}) => {
  const productExists = await Product.exists({ _id: productId })

  if (!productExists) {
    throw new ApiError(404, 'Product not found')
  }

  assertMediaLimits(files.map(({ kind }) => ({ kind })))

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    const review = await ProductReview.create({
      userId,
      productId,
      rating,
      headline,
      comment,
      media
    })

    return review.populate('userId', 'name')
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }
}

export const getProductReviews = async productId => {
  const productExists = await Product.exists({ _id: productId })

  if (!productExists) {
    throw new ApiError(404, 'Product not found')
  }

  return ProductReview.find({ productId })
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean()
}

export const getUserProductReviews = userId =>
  ProductReview.find({ userId })
    .populate('productId', 'title slug images')
    .sort({ createdAt: -1 })
    .lean()

export const getProductReviewById = async reviewId => {
  const review = await ProductReview.findById(reviewId)
    .populate('userId', 'name')
    .populate('productId', 'title slug images')
    .lean()

  if (!review) throwNotFound()

  return review
}

export const updateProductReview = async (
  reviewId,
  userId,
  { rating, headline, comment, removeMedia = [], files = [] }
) => {
  const review = await ProductReview.findOne({ _id: reviewId, userId })

  if (!review) throwNotFound()

  // Keep the files that were not removed, then add the new ones
  const removed = review.media.filter(item => removeMedia.includes(item.publicId))
  const kept = review.media.filter(item => !removeMedia.includes(item.publicId))

  assertMediaLimits([...kept, ...files.map(({ kind }) => ({ kind }))])

  const added = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    if (rating !== undefined) review.rating = rating
    if (headline !== undefined) review.headline = headline
    if (comment !== undefined) review.comment = comment
    review.media = [...kept.map(item => item.toObject()), ...added]

    await review.save()
  } catch (error) {
    await deleteReviewMedia(added)
    throw error
  }

  await deleteReviewMedia(removed)

  return review.populate('userId', 'name')
}

export const deleteProductReview = async (reviewId, userId) => {
  const review = await ProductReview.findOneAndDelete({ _id: reviewId, userId })

  if (!review) throwNotFound()

  await deleteReviewMedia(review.media)

  return review
}
