import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import { cacheResponse } from '../../middlewares/cache.middleware.js'
import {
  uploadReviewMedia,
  validateReviewMedia
} from '../../middlewares/upload.middleware.js'
import {
  createReviewController,
  deleteReviewController,
  getAllReviewsForAdminController,
  getMyReviewsController,
  getReviewByIdController,
  getReviewsController,
  setReviewVisibilityController,
  updateReviewController
} from './review.controller.js'
import {
  createReviewSchema,
  reviewIdSchema,
  reviewVisibilitySchema,
  updateReviewSchema
} from './review.validation.js'

const router = Router()

router.get('/', cacheResponse, getReviewsController)

// The signed-in user's own reviews (before the /:reviewId routes)
router.get('/mine', authenticate, getMyReviewsController)

// Admin: see every review and show or hide it (before the /:reviewId routes)
router.get(
  '/admin',
  authenticate,
  authorizeRoles('admin'),
  getAllReviewsForAdminController
)

router.patch(
  '/admin/:reviewId/visibility',
  authenticate,
  authorizeRoles('admin'),
  validate(reviewIdSchema, 'params'),
  validate(reviewVisibilitySchema, 'body'),
  setReviewVisibilityController
)

router.get(
  '/:reviewId',
  validate(reviewIdSchema, 'params'),
  getReviewByIdController
)

router.post(
  '/',
  authenticate,
  uploadReviewMedia,
  validateReviewMedia,
  validate(createReviewSchema, 'body'),
  createReviewController
)

router.patch(
  '/:reviewId',
  authenticate,
  uploadReviewMedia,
  validateReviewMedia,
  validate(reviewIdSchema, 'params'),
  validate(updateReviewSchema, 'body'),
  updateReviewController
)

router.delete(
  '/:reviewId',
  authenticate,
  validate(reviewIdSchema, 'params'),
  deleteReviewController
)

export default router
