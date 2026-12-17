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

// Turns search text into a safe case-insensitive RegExp
const createSearchPattern = searchText => {
  const escaped = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  return new RegExp(escaped, 'i')
}

// Builds pagination metadata for a paged review list
const buildReviewPagination = (page, limit, totalReviews) => {
  return {
    page,
    limit,
    totalReviews,
    totalPages: Math.ceil(totalReviews / limit),
    hasNextPage: page * limit < totalReviews,
    hasPrevPage: page > 1
  }
}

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

// Throws if the product id does not exist
const assertProductExists = async productId => {
  const productExists = await Product.exists({ _id: productId })

  if (!productExists) {
    throw new ApiError(404, 'Product not found')
  }
}

// Creates a product review with optional photos and video
export const createProductReview = async ({
  userId,
  productId,
  rating,
  headline,
  comment,
  files = []
}) => {
  await assertProductExists(productId)
  assertMediaLimits(files)

  const media = await uploadReviewFiles(files, MEDIA_FOLDER)
  let review

  try {
    review = await ProductReview.create({ userId, productId, rating, headline, comment, media })
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }

  return review.populate('userId', 'name profileImage')
}

// Public list of visible reviews for one product
export const getProductReviews = async productId => {
  await assertProductExists(productId)

  const reviews = await ProductReview.find({ productId: productId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name profileImage')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

// Seller dashboard: reviews on this seller's products, with search and paging
export const getSellerManagedProductReviews = async ({ sellerId, page = 1, limit = 10, search }) => {
  const productIds = await Product.distinct('_id', { seller: sellerId })
  const filter = { productId: mongoose.trusted({ $in: productIds }) }

  if (search) {
    const pattern = createSearchPattern(search)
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
      .populate('userId', 'name profileImage')
      .populate('productId', 'title slug')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ProductReview.countDocuments(filter)
  ])

  return {
    reviews,
    pagination: buildReviewPagination(page, limit, totalReviews)
  }
}

// Seller hides or shows a review on their products
export const setProductReviewVisibility = async ({ reviewId, sellerId, isHidden }) => {
  const productIds = await Product.distinct('_id', { seller: sellerId })
  const review = await ProductReview.findOneAndUpdate(
    { _id: reviewId, productId: mongoose.trusted({ $in: productIds }) },
    { $set: { isHidden } },
    { new: true, runValidators: true }
  )
    .populate('userId', 'name profileImage')
    .populate('productId', 'title slug')

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  return review
}

// All product reviews written by one user
export const getUserProductReviews = async userId => {
  const reviews = await ProductReview.find({ userId: userId })
    .populate('productId', 'title slug images')
    .sort({ createdAt: -1 })
    .lean()

  return reviews
}

// One visible product review by id
export const getProductReviewById = async reviewId => {
  const review = await ProductReview.findOne({ _id: reviewId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name profileImage')
    .populate('productId', 'title slug images')
    .lean()

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  return review
}

// User updates their own product review and media
export const updateProductReview = async (reviewId, userId, data) => {
  const { rating, headline, comment, removeMedia = [], files = [] } = data

  const review = await ProductReview.findOne({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  const { keptMedia, removedMedia } = splitReviewMedia(review.media, removeMedia)

  assertMediaLimits(keptMedia.concat(files))

  const newMedia = await uploadReviewFiles(files, MEDIA_FOLDER)

  try {
    if (rating !== undefined) review.rating = rating
    if (headline !== undefined) review.headline = headline
    if (comment !== undefined) review.comment = comment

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

// User deletes their own product review
export const deleteProductReview = async (reviewId, userId) => {
  const review = await ProductReview.findOneAndDelete({ _id: reviewId, userId: userId })

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  await deleteReviewMedia(review.media)

  return review
}