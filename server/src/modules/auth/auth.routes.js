import { Router } from "express";
import {
  login,
  googleLogin,
  refresh,
  logout,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} from "./auth.controller.js";
import {
  loginSchema,
  googleLoginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
} from "./auth.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { authLimiter } from "../../config/security.js";
import { requireFrontendOrigin } from "../../middlewares/requireFrontendOrigin.middleware.js";

const router = Router();

// Email + password login
router.post("/login", authLimiter, validate(loginSchema), login);

// Google ID token login (creates user if new)
router.post("/google", authLimiter, validate(googleLoginSchema), googleLogin);

// Rotate access token using httpOnly refresh cookie
router.post("/refresh", authLimiter, requireFrontendOrigin, refresh);

// End session and clear refresh cookie
router.post("/logout", requireFrontendOrigin, logout);

// Forgot password: email → OTP → new password
router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
);
router.post(
  "/verify-reset-otp",
  authLimiter,
  validate(verifyResetOtpSchema),
  verifyResetOtp
);
router.post(
  "/reset-password",
  authLimiter,
  validate(resetPasswordSchema),
  resetPassword
);

export default router;
