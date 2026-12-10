import Product from '../product/product.model.js'
import ProductReview from './product-review.model.js'
import { ApiError } from '../../utils/ApiError.js'

const throwNotFound = () => {
  throw new ApiError(404, 'Product review not found')
}

export const createProductReview = async ({ userId, productId, rating, headline, comment }) => {
  const productExists = await Product.exists({ _id: productId })

  if (!productExists) {
    throw new ApiError(404, 'Product not found')
  }

  const review = await ProductReview.create({
    userId,
    productId,
    rating,
    headline,
    comment
  })

  return review.populate('userId', 'name')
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

export const updateProductReview = async (reviewId, userId, updateData) => {
  const review = await ProductReview.findOneAndUpdate(
    { _id: reviewId, userId },
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('userId', 'name')

  if (!review) throwNotFound()

  return review
}

export const deleteProductReview = async (reviewId, userId) => {
  const review = await ProductReview.findOneAndDelete({ _id: reviewId, userId })

  if (!review) throwNotFound()

  return review
}
