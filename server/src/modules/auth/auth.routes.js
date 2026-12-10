
import { Router } from "express";

import { login, googleLogin, refresh, logout } from "./auth.controller.js";
import { loginSchema, googleLoginSchema } from "./auth.validation.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { authLimiter } from "../../config/security.js";
import { requireFrontendOrigin } from "../../middlewares/requireFrontendOrigin.middleware.js";

const router = Router();

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

router.post(
  "/google",
  authLimiter,
  validate(googleLoginSchema),
  googleLogin
);

router.post(
  "/refresh",
  authLimiter,
  requireFrontendOrigin,
  refresh
);

router.post(
  "/logout",
  requireFrontendOrigin,
  logout
);

export default router;
