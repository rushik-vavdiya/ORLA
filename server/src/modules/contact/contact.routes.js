import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  createContactController,
  getAllContactsController
} from './contact.controller.js'
import { createContactSchema } from './contact.validation.js'

const router = Router()

router.post('/', validate(createContactSchema), createContactController)
router.get('/', authenticate, authorizeRoles('admin'), getAllContactsController)

export default router
