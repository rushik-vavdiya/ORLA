import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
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
  getUserProductReviewsController,
  updateProductReviewController
} from './product-review.controller.js'
import {
  createProductReviewSchema,
  productIdSchema,
  productReviewIdSchema,
  updateProductReviewSchema
} from './product-review.validation.js'

const router = Router()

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
