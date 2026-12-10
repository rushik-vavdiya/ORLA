import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import {
  upload as uploadImage,
  validateImageFile
} from '../../middlewares/upload.middleware.js'
import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  addVariantImageController,
  createVariantController,
  deleteVariantController,
  deleteVariantImageController,
  getVariantByIdController,
  getVariantsController,
  updateVariantController
} from './variant.controller.js'
import {
  createVariantSchema,
  getVariantsQuerySchema,
  updateVariantSchema,
  variantIdSchema,
  variantImageIdSchema
} from './variant.validation.js'

const router = Router()

router.use(authenticate, requireApprovedSeller)

router.post(
  '/',
  validate(createVariantSchema, 'body'),
  createVariantController
)

router.get(
  '/',
  validate(getVariantsQuerySchema, 'query'),
  getVariantsController
)

router.get(
  '/:variantId',
  validate(variantIdSchema, 'params'),
  getVariantByIdController
)

router.patch(
  '/:variantId',
  validate(variantIdSchema, 'params'),
  validate(updateVariantSchema, 'body'),
  updateVariantController
)

router.delete(
  '/:variantId',
  validate(variantIdSchema, 'params'),
  deleteVariantController
)

router.post(
  '/:variantId/images',
  validate(variantIdSchema, 'params'),
  uploadImage.single('image'),
  validateImageFile,
  addVariantImageController
)

router.delete(
  '/:variantId/images/:imageId',
  validate(variantImageIdSchema, 'params'),
  deleteVariantImageController
)

export default router
