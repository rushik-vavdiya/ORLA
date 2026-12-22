import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { upload, validateImageFile } from '../../middlewares/upload.middleware.js'
import { cacheResponse } from '../../middlewares/cache.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  getSiteSettingsController,
  updateSiteFooterController,
  updateSiteSeoController,
  updateSiteSettingsController,
  uploadSiteLogoController
} from './site-settings.controller.js'
import {
  updateSiteFooterSchema,
  updateSiteSeoSchema,
  updateSiteSettingsSchema
} from './site-settings.validation.js'

const router = Router()

router.get('/', cacheResponse, getSiteSettingsController)

router.patch(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validate(updateSiteSettingsSchema, 'body'),
  updateSiteSettingsController
)

router.patch(
  '/seo',
  authenticate,
  authorizeRoles('admin'),
  validate(updateSiteSeoSchema, 'body'),
  updateSiteSeoController
)

router.patch(
  '/footer',
  authenticate,
  authorizeRoles('admin'),
  validate(updateSiteFooterSchema, 'body'),
  updateSiteFooterController
)

router.post(
  '/logo',
  authenticate,
  authorizeRoles('admin'),
  upload.single('image'),
  validateImageFile,
  uploadSiteLogoController
)

export default router
