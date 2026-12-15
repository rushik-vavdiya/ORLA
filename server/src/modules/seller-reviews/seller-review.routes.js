import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createSellerReviewController,
  deleteSellerReviewController,
  getMySellerReviewController,
  getSellerReviewsController,
  updateSellerReviewController
} from './seller-review.controller.js'
import {
  createSellerReviewSchema,
  sellerIdSchema,
  sellerReviewIdSchema,
  updateSellerReviewSchema
} from './seller-review.validation.js'

const router = Router()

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
