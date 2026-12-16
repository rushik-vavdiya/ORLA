import mongoose from 'mongoose'
import User from '../user/user.model.js'
import Product from '../product/product.model.js'
import ProductReview from './product-review.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  assertMediaLimits,
  deleteReviewMedia,
  uploadReviewFiles
} from '../upload/review-media.service.js'

const MEDIA_FOLDER = 'orla/reviews/products'
const VISIBLE_REVIEWS = { isHidden: mongoose.trusted({ $ne: true }) }

const checkProductExists = async productId => {
  const productExists = await Product.exists({ _id: productId })

  if (!productExists) {
    throw new ApiError(404, 'Product not found')
  }
}

export const createProductReview = async ({
  userId,
  productId,
  rating,
  headline,
  comment,
  files = []
}) => {
  await checkProductExists(productId)
  assertMediaLimits(files)

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)
  let review

  try {
    review = await ProductReview.create({ userId, productId, rating, headline, comment, media })
  } catch (error) {
    // Saving failed, so remove the uploaded files
    await deleteReviewMedia(media)
    throw error
  }

  return review.populate('userId', 'name')
}

export const getProductReviews = async productId => {
  await checkProductExists(productId)

  const reviews = await ProductReview.find({ productId: productId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

export const getSellerManagedProductReviews = async ({ sellerId, page = 1, limit = 10, search }) => {
  const productIds = await Product.distinct('_id', { seller: sellerId })
  const filter = { productId: mongoose.trusted({ $in: productIds }) }

  // Product name, customer name, headline or review text
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    const [matchedProducts, matchedUsers] = await Promise.all([
      Product.distinct('_id', { seller: sellerId, title: pattern }),
      User.find({ name: pattern }).distinct('_id')
    ])
    filter.$or = [
      { headline: pattern },
      { comment: pattern },
      { productId: mongoose.trusted({ $in: matchedProducts }) },
      { userId: mongoose.trusted({ $in: matchedUsers }) }
    ]
  }
  const [reviews, totalReviews] = await Promise.all([
    ProductReview.find(filter)
      .populate('userId', 'name')
      .populate('productId', 'title slug')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ProductReview.countDocuments(filter)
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

export const setProductReviewVisibility = async ({ reviewId, sellerId, isHidden }) => {
  const productIds = await Product.distinct('_id', { seller: sellerId })
  const review = await ProductReview.findOneAndUpdate(
    { _id: reviewId, productId: mongoose.trusted({ $in: productIds }) },
    { $set: { isHidden } },
    { new: true, runValidators: true }
  )
    .populate('userId', 'name')
    .populate('productId', 'title slug')

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  return review
}

export const getUserProductReviews = async userId => {
  const reviews = await ProductReview.find({ userId: userId })
    .populate('productId', 'title slug images')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

export const getProductReviewById = async reviewId => {
  const review = await ProductReview.findOne({ _id: reviewId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name')
    .populate('productId', 'title slug images')
    .lean()

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  return review
}

export const updateProductReview = async (reviewId, userId, data) => {
  const { rating, headline, comment, removeMedia = [], files = [] } = data

  const review = await ProductReview.findOne({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  // Split the old files into "keep" and "remove"
  const keptFiles = []
  const removedFiles = []

  for (const item of review.media) {
    if (removeMedia.includes(item.publicId)) {
      removedFiles.push(item)
    } else {
      keptFiles.push(item)
    }
  }

  assertMediaLimits(keptFiles.concat(files))

  const newFiles = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    // Change only the fields that were sent
    if (rating !== undefined) review.rating = rating
    if (headline !== undefined) review.headline = headline
    if (comment !== undefined) review.comment = comment

    const keptObjects = keptFiles.map(item => item.toObject())
    review.media = keptObjects.concat(newFiles)

    await review.save()
  } catch (error) {
    await deleteReviewMedia(newFiles)
    throw error
  }

  await deleteReviewMedia(removedFiles)

  return review.populate('userId', 'name')
}

export const deleteProductReview = async (reviewId, userId) => {
  const review = await ProductReview.findOneAndDelete({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  await deleteReviewMedia(review.media)

  return review
}
