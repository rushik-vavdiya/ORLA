import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createNewsletterSignupController,
  getAllNewsletterSignupsController
} from './newsletter.controller.js'
import { createNewsletterSignupSchema } from './newsletter.validation.js'

const router = Router()

router.post('/', validate(createNewsletterSignupSchema), createNewsletterSignupController)
router.get('/', authenticate, authorizeRoles('admin'), getAllNewsletterSignupsController)

export default router
