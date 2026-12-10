
import { Router } from "express";

import {
  register,
  getMe,
  block,
  unblock,
  getUsersController,
} from "./user.controller.js";
import {
  registerUserSchema,
  userIdSchema,
  getUsersQuerySchema,
} from "./user.validation.js";

import { validate } from "../../middlewares/validate.middleware.js";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// Public: customer registration
router.post(
  "/register",
  validate(registerUserSchema),
  register
);

// Private: current user profile
router.get(
  "/me",
  authenticate,
  getMe
);

router.patch(
  "/admin/:userId/block",
  authenticate,
  authorizeRoles("admin"),
  validate(userIdSchema, "params"),
  block
);


router.patch(
  "/admin/:userId/unblock",
  authenticate,
  authorizeRoles("admin"),
  validate(userIdSchema, "params"),
  unblock
);

router.get(
  "/admin",
  authenticate,
  authorizeRoles("admin"),
  validate(getUsersQuerySchema, "query"),
  getUsersController
);
export default router;
