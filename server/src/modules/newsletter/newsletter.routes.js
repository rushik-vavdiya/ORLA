import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createNewsletterSignupController,
  getAllNewsletterSignupsController
} from './newsletter.controller.js'
import { createNewsletterSignupSchema } from './newsletter.validation.js'
import emailTemplateRouter from './email-template.routes.js'

const router = Router()

router.post('/', validate(createNewsletterSignupSchema), createNewsletterSignupController)
router.get('/', authenticate, authorizeRoles('admin'), getAllNewsletterSignupsController)

// Admin email templates + send — see email-template.routes.js
router.use('/templates', authenticate, authorizeRoles('admin'), emailTemplateRouter)

export default router