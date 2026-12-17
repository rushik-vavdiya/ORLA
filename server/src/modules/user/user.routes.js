import { Router } from "express";
import {
  register,
  getMe,
  block,
  unblock,
  getUsersController,
  changePasswordController,
  updateMyProfileController,
  updateProfilePhotoController,
  removeProfilePhotoController,
} from "./user.controller.js";
import {
  registerUserSchema,
  userIdSchema,
  getUsersQuerySchema,
  changePasswordSchema,
  updateUserProfileSchema,
} from "./user.validation.js";
import {
  upload as uploadImage,
  validateImageFile,
} from "../../middlewares/upload.middleware.js";
import { authLimiter } from "../../config/security.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// Public: customer registration
router.post("/register", validate(registerUserSchema), register);

// Private: current user profile
router.get("/me", authenticate, getMe);

router.patch(
  "/me",
  authenticate,
  validate(updateUserProfileSchema),
  updateMyProfileController
);

router.patch(
  "/me/password",
  authenticate,
  authLimiter,
  validate(changePasswordSchema),
  changePasswordController
);

router.patch(
  "/me/photo",
  authenticate,
  uploadImage.single("photo"),
  validateImageFile,
  updateProfilePhotoController
);

router.delete("/me/photo", authenticate, removeProfilePhotoController);

// Admin: block / unblock / list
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
