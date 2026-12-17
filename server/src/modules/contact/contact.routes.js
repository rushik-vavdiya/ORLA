import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createContactController,
  getAllContactsController,
  replyContactController,
  unansweredCountController
} from './contact.controller.js'
import {
  contactIdSchema,
  createContactSchema,
  replyContactSchema
} from './contact.validation.js'

const router = Router()

router.post('/', validate(createContactSchema), createContactController)

router.get('/', authenticate, authorizeRoles('admin'), getAllContactsController)
router.get('/unanswered-count', authenticate, authorizeRoles('admin'), unansweredCountController)

router.post(
  '/:contactId/reply',
  authenticate,
  authorizeRoles('admin'),
  validate(contactIdSchema, 'params'),
  validate(replyContactSchema),
  replyContactController
)

export default router