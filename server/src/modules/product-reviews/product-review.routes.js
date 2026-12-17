/**
 * Product reviews — mounted at /api/v1/product-reviews
 * Seller routes (/seller/manage) before /:reviewId so paths do not collide
 */
import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  uploadReviewMedia,
  validateReviewMedia
} from '../../middlewares/upload.middleware.js'
import {
  createProductReviewController,
  deleteProductReviewController,
  getProductReviewByIdController,
  getProductReviewsController,
  getSellerManagedProductReviewsController,
  getUserProductReviewsController,
  setProductReviewVisibilityController,
  updateProductReviewController
} from './product-review.controller.js'
import {
  createProductReviewSchema,
  productReviewVisibilitySchema,
  productIdSchema,
  productReviewIdSchema,
  sellerProductReviewListQuerySchema,
  updateProductReviewSchema
} from './product-review.validation.js'

const router = Router()

router.get(
  '/seller/manage',
  authenticate,
  requireApprovedSeller,
  validate(sellerProductReviewListQuerySchema, 'query'),
  getSellerManagedProductReviewsController
)

router.patch(
  '/seller/manage/:reviewId/visibility',
  authenticate,
  requireApprovedSeller,
  validate(productReviewIdSchema, 'params'),
  validate(productReviewVisibilitySchema, 'body'),
  setProductReviewVisibilityController
)

router.get(
  '/product/:productId',
  validate(productIdSchema, 'params'),
  getProductReviewsController
)

router.get('/user', authenticate, getUserProductReviewsController)

router.get(
  '/:reviewId',
  validate(productReviewIdSchema, 'params'),
  getProductReviewByIdController
)

router.post(
  '/',
  authenticate,
  uploadReviewMedia,
  validateReviewMedia,
  validate(createProductReviewSchema, 'body'),
  createProductReviewController
)

router.patch(
  '/:reviewId',
  authenticate,
  uploadReviewMedia,
  validateReviewMedia,
  validate(productReviewIdSchema, 'params'),
  validate(updateProductReviewSchema, 'body'),
  updateProductReviewController
)

router.delete(
  '/:reviewId',
  authenticate,
  validate(productReviewIdSchema, 'params'),
  deleteProductReviewController
)

export default router