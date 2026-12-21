// Copied from the Auth starter (modules/auth/auth.routes.js).
// ORLA extras kept: requireFrontendOrigin on refresh/logout, and ORLA's
// own upload + rate-limit middleware.
import { Router } from "express";
import * as auth from "./auth.controller.js";
import * as schema from "./auth.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { upload, validateImageFile } from "../../middlewares/upload.middleware.js";
import { authLimiter, otpLimiter } from "../../config/security.js";
import { requireFrontendOrigin } from "../../middlewares/requireFrontendOrigin.middleware.js";

const router = Router();

// The profile photo on sign-up is optional: only check it when one was sent
const optionalImage = (req, res, next) => (req.file ? validateImageFile(req, res, next) : next());

// Public
router.post(
  "/register",
  authLimiter,
  upload.single("avatar"),
  optionalImage,
  validate(schema.registerSchema),
  auth.register
);
router.post("/login", authLimiter, validate(schema.loginSchema), auth.login);
router.post("/refresh", authLimiter, requireFrontendOrigin, auth.refresh);
router.post("/logout", requireFrontendOrigin, auth.logout);

router.post("/verify-email", otpLimiter, validate(schema.verifyEmailSchema), auth.verifyEmail);
router.post("/resend-verification", otpLimiter, validate(schema.emailOnlySchema), auth.resendVerification);
router.post("/forgot-password", otpLimiter, validate(schema.emailOnlySchema), auth.forgotPassword);
router.post("/reset-password", otpLimiter, validate(schema.resetPasswordSchema), auth.resetPassword);

// Logged in
router.get("/me", authenticate, auth.getMe);
router.post("/change-password", authenticate, validate(schema.changePasswordSchema), auth.changePassword);
router.post("/logout-all", authenticate, auth.logoutAll);
router.get("/sessions", authenticate, auth.listSessions);
router.delete("/sessions/:id", authenticate, auth.revokeSession);

export default router;
