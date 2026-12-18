import { Router } from 'express'
import {
  login,
  googleLogin,
  refresh,
  logout,
  forgotPassword,
  verifyResetOtp,
  resetPassword
} from './auth.controller.js'
import {
  loginSchema,
  googleLoginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema
} from './auth.validation.js'
import { validate } from '../../middlewares/validate.middleware.js'
import { authLimiter } from '../../config/security.js'
import { requireFrontendOrigin } from '../../middlewares/requireFrontendOrigin.middleware.js'

const router = Router()

router.post('/login', authLimiter, validate(loginSchema), login)

router.post('/google', authLimiter, validate(googleLoginSchema), googleLogin)

router.post('/refresh', authLimiter, requireFrontendOrigin, refresh)

router.post('/logout', requireFrontendOrigin, logout)

router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
)

router.post(
  '/verify-reset-otp',
  authLimiter,
  validate(verifyResetOtpSchema),
  verifyResetOtp
)

router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordSchema),
  resetPassword
)

export default router
