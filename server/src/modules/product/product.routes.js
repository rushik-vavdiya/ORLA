import { Router } from 'express'

import {
  getAllProductsController,
  getProductSellersController,
  getFeaturedSellerGroupsController,
  getFeaturedOffersController,
  getFeaturedProductsController,
  getBestSellersController,
  getPublicProductBySlugController,
  createProductController,
  getSellerProductsController,
  getSellerProductByIdController,
  updateProductController,
  archiveProductController,
  publishProductController,
  addProductImageController
} from './product.controller.js'

import { authenticate } from '../../middlewares/auth.middleware.js'

import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'

import { validate } from '../../middlewares/validate.middleware.js'
import {
  upload as uploadImage,
  validateImageFile
} from '../../middlewares/upload.middleware.js'

import {
  createProductSchema,
  productIdSchema,
  updateProductSchema,
  getSellerProductsQuerySchema,
  getAllProductsQuerySchema,
  productSlugSchema,
  addProductImageSchema
} from './product.validation.js'

const router = Router()

router.get(
  '/all',
  validate(getAllProductsQuerySchema, 'query'),
  getAllProductsController
)

router.get('/sellers', getProductSellersController)

router.get('/featured-sellers', getFeaturedSellerGroupsController)

router.get('/offers', getFeaturedOffersController)

// The best product of each seller (most ordered, most reviewed, best rated)
router.get('/best-sellers', getBestSellersController)

// Newest product of every seller
router.get('/featured', getFeaturedProductsController)

router.get(
  '/public/:slug',
  validate(productSlugSchema, 'params'),
  getPublicProductBySlugController
)

router.use(authenticate, requireApprovedSeller)

router.post('/', validate(createProductSchema, 'body'), createProductController)

router.get(
  '/',
  validate(getSellerProductsQuerySchema, 'query'),
  getSellerProductsController
)

router.get(
  '/:productId',
  validate(productIdSchema, 'params'),
  getSellerProductByIdController
)

router.patch(
  '/:productId',
  validate(productIdSchema, 'params'),
  validate(updateProductSchema, 'body'),
  updateProductController
)

router.patch(
  '/:productId/publish',
  validate(productIdSchema, 'params'),
  publishProductController
)

router.post(
  '/:productId/images',
  validate(productIdSchema, 'params'),
  uploadImage.single('image'),
  validateImageFile,
  validate(addProductImageSchema, 'body'),
  addProductImageController
)

router.delete(
  '/:productId',
  validate(productIdSchema, 'params'),
  archiveProductController
)

export default router
