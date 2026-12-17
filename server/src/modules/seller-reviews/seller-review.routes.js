/**
 * Seller (store) reviews — mounted at /api/v1/seller-reviews
 * /manage and /store/:sellerId before /:reviewId
 */
import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createSellerReviewController,
  deleteSellerReviewController,
  getSellerManagedReviewsController,
  getMySellerReviewController,
  getSellerReviewsController,
  setSellerReviewVisibilityController,
  updateSellerReviewController
} from './seller-review.controller.js'
import {
  createSellerReviewSchema,
  sellerReviewListQuerySchema,
  sellerIdSchema,
  sellerReviewIdSchema,
  sellerReviewVisibilitySchema,
  updateSellerReviewSchema
} from './seller-review.validation.js'

const router = Router()

router.get(
  '/manage',
  authenticate,
  requireApprovedSeller,
  validate(sellerReviewListQuerySchema, 'query'),
  getSellerManagedReviewsController
)

router.patch(
  '/manage/:reviewId/visibility',
  authenticate,
  requireApprovedSeller,
  validate(sellerReviewIdSchema, 'params'),
  validate(sellerReviewVisibilitySchema, 'body'),
  setSellerReviewVisibilityController
)

router.get(
  '/store/:sellerId',
  validate(sellerIdSchema, 'params'),
  getSellerReviewsController
)

router.get(
  '/mine/:sellerId',
  authenticate,
  validate(sellerIdSchema, 'params'),
  getMySellerReviewController
)

router.post(
  '/',
  authenticate,
  validate(createSellerReviewSchema, 'body'),
  createSellerReviewController
)

router.patch(
  '/:reviewId',
  authenticate,
  validate(sellerReviewIdSchema, 'params'),
  validate(updateSellerReviewSchema, 'body'),
  updateSellerReviewController
)

router.delete(
  '/:reviewId',
  authenticate,
  validate(sellerReviewIdSchema, 'params'),
  deleteSellerReviewController
)

export default router