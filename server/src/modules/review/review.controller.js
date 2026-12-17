/** HTTP handlers for website reviews — thin layer over review.service.js */
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { getReviewFiles } from '../upload/review-media.service.js'
import {
  createReview,
  deleteReview,
  getAllReviewsForAdmin,
  getReviewById,
  getReviews,
  getReviewsByUser,
  setReviewVisibility,
  updateReview
} from './review.service.js'

export const createReviewController = asyncHandler(async (req, res) => {
  const review = await createReview({
    ...req.validated.body,
    files: getReviewFiles(req),
    userId: req.auth.userId
  })

  return sendResponse(req, res, 201, 'Review created successfully', review)
})

export const getReviewsController = asyncHandler(async (req, res) => {
  const reviews = await getReviews()
  return sendResponse(req, res, 200, 'Reviews fetched successfully', reviews)
})

export const getMyReviewsController = asyncHandler(async (req, res) => {
  const reviews = await getReviewsByUser(req.auth.userId)
  return sendResponse(req, res, 200, 'Reviews fetched successfully', reviews)
})

export const getAllReviewsForAdminController = asyncHandler(async (req, res) => {
  const reviews = await getAllReviewsForAdmin()
  return sendResponse(req, res, 200, 'Reviews fetched successfully', reviews)
})

export const setReviewVisibilityController = asyncHandler(async (req, res) => {
  const { isHidden } = req.validated.body
  const review = await setReviewVisibility(req.validated.params.reviewId, isHidden)

  return sendResponse(
    req,
    res,
    200,
    isHidden ? 'Review hidden' : 'Review shown',
    review
  )
})

export const getReviewByIdController = asyncHandler(async (req, res) => {
  const review = await getReviewById(req.validated.params.reviewId)
  return sendResponse(req, res, 200, 'Review fetched successfully', review)
})

export const updateReviewController = asyncHandler(async (req, res) => {
  const review = await updateReview(
    req.validated.params.reviewId,
    req.auth.userId,
    { ...req.validated.body, files: getReviewFiles(req) }
  )

  return sendResponse(req, res, 200, 'Review updated successfully', review)
})

export const deleteReviewController = asyncHandler(async (req, res) => {
  await deleteReview(req.validated.params.reviewId, req.auth.userId)
  return sendResponse(req, res, 200, 'Review deleted successfully')
})