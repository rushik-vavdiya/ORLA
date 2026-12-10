import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import { getDashboardStatsController } from './admin.controller.js'
import { dashboardStatsQuerySchema } from './admin.validation.js'

const router = Router()

router.get(
  '/dashboard',
  authenticate,
  authorizeRoles('admin'),
  validate(dashboardStatsQuerySchema, 'query'),
  getDashboardStatsController
)

export default router
