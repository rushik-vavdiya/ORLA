/** HTTP handlers for seller (store) reviews */
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  createSellerReview,
  deleteSellerReview,
  getSellerManagedReviews,
  getMySellerReview,
  getSellerReviews,
  setSellerReviewVisibility,
  updateSellerReview
} from './seller-review.service.js'

export const getSellerReviewsController = asyncHandler(async (req, res) => {
  const result = await getSellerReviews(req.validated.params.sellerId)
  return sendResponse(req, res, 200, 'Store reviews fetched successfully', result)
})

export const getSellerManagedReviewsController = asyncHandler(async (req, res) => {
  const result = await getSellerManagedReviews({
    sellerId: req.seller._id,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Store reviews fetched successfully', result)
})

export const setSellerReviewVisibilityController = asyncHandler(async (req, res) => {
  const review = await setSellerReviewVisibility({
    reviewId: req.validated.params.reviewId,
    sellerId: req.seller._id,
    isHidden: req.validated.body.isHidden
  })

  return sendResponse(req, res, 200, 'Store review visibility updated successfully', { review })
})

export const getMySellerReviewController = asyncHandler(async (req, res) => {
  const review = await getMySellerReview({
    sellerId: req.validated.params.sellerId,
    userId: req.auth.userId
  })

  return sendResponse(req, res, 200, 'Your store review fetched successfully', { review })
})

export const createSellerReviewController = asyncHandler(async (req, res) => {
  const review = await createSellerReview({
    ...req.validated.body,
    userId: req.auth.userId
  })

  return sendResponse(req, res, 201, 'Store review created successfully', { review })
})

export const updateSellerReviewController = asyncHandler(async (req, res) => {
  const review = await updateSellerReview(
    req.validated.params.reviewId,
    req.auth.userId,
    req.validated.body
  )

  return sendResponse(req, res, 200, 'Store review updated successfully', { review })
})

export const deleteSellerReviewController = asyncHandler(async (req, res) => {
  await deleteSellerReview(req.validated.params.reviewId, req.auth.userId)
  return sendResponse(req, res, 200, 'Store review deleted successfully')
})