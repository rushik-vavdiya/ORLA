import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware.js'
import {
  upload as uploadImage,
  validateImageFile
} from '../../middlewares/upload.middleware.js'
import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  addColorImageController,
  addVariantImageController,
  createVariantController,
  deleteColorImageController,
  deleteVariantController,
  deleteVariantImageController,
  getVariantByIdController,
  getVariantsController,
  updateVariantController
} from './variant.controller.js'
import {
  colorImageBodySchema,
  colorImageDeleteQuerySchema,
  createVariantSchema,
  getVariantsQuerySchema,
  updateVariantSchema,
  variantIdSchema,
  variantImageIdSchema
} from './variant.validation.js'

const router = Router()

router.use(authenticate, requireApprovedSeller)

// --- CRUD ---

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

// --- Color-wide images (all sizes of one color share the same photos) ---

// Photos shared by every variant of one color. Registered before "/:variantId"
// so "color-images" is not read as a variant id.
router.post(
  '/color-images',
  uploadImage.single('image'),
  validateImageFile,
  validate(colorImageBodySchema, 'body'),
  addColorImageController
)

router.delete(
  '/color-images',
  validate(colorImageDeleteQuerySchema, 'query'),
  deleteColorImageController
)

// --- Single variant ---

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

// --- Per-variant images ---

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
