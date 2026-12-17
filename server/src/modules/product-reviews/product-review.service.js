/**
 * Business logic for product reviews (CRUD, seller dashboard, visibility).
 */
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

/** Escape user search text so it is safe inside a RegExp */
const createSearchPattern = searchText => {
  const escaped = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(escaped, 'i')
}

/** Page metadata returned with seller review lists */
const buildReviewPagination = (page, limit, totalReviews) => ({
  page,
  limit,
  totalReviews,
  totalPages: Math.ceil(totalReviews / limit),
  hasNextPage: page * limit < totalReviews,
  hasPrevPage: page > 1
})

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

const assertProductExists = async productId => {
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
  await assertProductExists(productId)
  assertMediaLimits(files)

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
    return review.populate('userId', 'name profileImage')
  } catch (error) {
    await deleteReviewMedia(media)
    throw error
  }
}

export const getProductReviews = async productId => {
  await assertProductExists(productId)

  return ProductReview.find({ productId, ...VISIBLE_REVIEWS })
    .populate('userId', 'name profileImage')
    .sort({ createdAt: -1 })
    .lean()
}

export const getSellerManagedProductReviews = async ({
  sellerId,
  page = 1,
  limit = 10,
  search
}) => {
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

export const getUserProductReviews = async userId => {
  return ProductReview.find({ userId })
    .populate('productId', 'title slug images')
    .sort({ createdAt: -1 })
    .lean()
}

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

export const updateProductReview = async (reviewId, userId, data) => {
  const { rating, headline, comment, removeMedia = [], files = [] } = data

  const review = await ProductReview.findOne({ _id: reviewId, userId })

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

export const deleteProductReview = async (reviewId, userId) => {
  const review = await ProductReview.findOneAndDelete({ _id: reviewId, userId })

  if (!review) {
    throw new ApiError(404, 'Product review not found')
  }

  await deleteReviewMedia(review.media)

  return review
}