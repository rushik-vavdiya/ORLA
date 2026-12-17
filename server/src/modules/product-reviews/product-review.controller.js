/** HTTP handlers for product reviews */
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { getReviewFiles } from '../upload/review-media.service.js'
import {
  createProductReview,
  deleteProductReview,
  getSellerManagedProductReviews,
  getProductReviewById,
  getProductReviews,
  getUserProductReviews,
  setProductReviewVisibility,
  updateProductReview
} from './product-review.service.js'

export const createProductReviewController = asyncHandler(async (req, res) => {
  const review = await createProductReview({
    ...req.validated.body,
    files: getReviewFiles(req),
    userId: req.auth.userId
  })

  return sendResponse(req, res, 201, 'Product review created successfully', review)
})

export const getProductReviewsController = asyncHandler(async (req, res) => {
  const reviews = await getProductReviews(req.validated.params.productId)
  return sendResponse(req, res, 200, 'Product reviews fetched successfully', reviews)
})

export const getSellerManagedProductReviewsController = asyncHandler(async (req, res) => {
  const result = await getSellerManagedProductReviews({
    sellerId: req.seller._id,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Product reviews fetched successfully', result)
})

export const setProductReviewVisibilityController = asyncHandler(async (req, res) => {
  const review = await setProductReviewVisibility({
    reviewId: req.validated.params.reviewId,
    sellerId: req.seller._id,
    isHidden: req.validated.body.isHidden
  })

  return sendResponse(req, res, 200, 'Product review visibility updated successfully', { review })
})

export const getUserProductReviewsController = asyncHandler(async (req, res) => {
  const reviews = await getUserProductReviews(req.auth.userId)
  return sendResponse(req, res, 200, 'Your product reviews fetched successfully', reviews)
})

export const getProductReviewByIdController = asyncHandler(async (req, res) => {
  const review = await getProductReviewById(req.validated.params.reviewId)
  return sendResponse(req, res, 200, 'Product review fetched successfully', review)
})

export const updateProductReviewController = asyncHandler(async (req, res) => {
  const review = await updateProductReview(
    req.validated.params.reviewId,
    req.auth.userId,
    { ...req.validated.body, files: getReviewFiles(req) }
  )

  return sendResponse(req, res, 200, 'Product review updated successfully', review)
})

export const deleteProductReviewController = asyncHandler(async (req, res) => {
  await deleteProductReview(req.validated.params.reviewId, req.auth.userId)
  return sendResponse(req, res, 200, 'Product review deleted successfully')
})