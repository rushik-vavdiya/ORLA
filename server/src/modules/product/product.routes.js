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
  changeProductStatusController,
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
  productStatusSchema,
  getSellerProductsQuerySchema,
  getAllProductsQuerySchema,
  productSlugSchema,
  addProductImageSchema
} from './product.validation.js'

import { cacheResponse } from '../../middlewares/cache.middleware.js'

const router = Router()

router.get(
  '/all',
  cacheResponse,
  validate(getAllProductsQuerySchema, 'query'),
  getAllProductsController
)

router.get('/sellers', cacheResponse, getProductSellersController)

router.get('/featured-sellers', cacheResponse, getFeaturedSellerGroupsController)

router.get('/offers', cacheResponse, getFeaturedOffersController)

// The best product of each seller (most ordered, most reviewed, best rated)
router.get('/best-sellers', cacheResponse, getBestSellersController)

// Newest product of every seller
router.get('/featured', cacheResponse, getFeaturedProductsController)

router.get(
  '/public/:slug',
  cacheResponse,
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
  '/:productId/status',
  validate(productIdSchema, 'params'),
  validate(productStatusSchema, 'body'),
  changeProductStatusController
)

router.post(
  '/:productId/images',
  validate(productIdSchema, 'params'),
  uploadImage.single('image'),
  validateImageFile,
  validate(addProductImageSchema, 'body'),
  addProductImageController
)

export default router
