import { Router } from "express";

import {
  createCategoryController,
  getCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
  addCategoryImageController,
} from "./category.controller.js";

import { authenticate, authorizeRoles } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  upload as uploadImage,
  validateImageFile,
} from "../../middlewares/upload.middleware.js";

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdSchema,
  addCategoryImageSchema,
} from "./category.validation.js";

const router = Router();

// Public routes
router.get("/", getCategoriesController);

router.get(
  "/:categoryId",
  validate(categoryIdSchema, "params"),
  getCategoryByIdController
);

// Admin routes
router.post(
  "/",
  authenticate,
  authorizeRoles("admin"),
  validate(createCategorySchema, "body"),
  createCategoryController
);

router.patch(
  "/:categoryId",
  authenticate,
  authorizeRoles("admin"),
  validate(categoryIdSchema, "params"),
  validate(updateCategorySchema, "body"),
  updateCategoryController
);

router.delete(
  "/:categoryId",
  authenticate,
  authorizeRoles("admin"),
  validate(categoryIdSchema, "params"),
  deleteCategoryController
);

router.post(
  "/:categoryId/images",
  authenticate,
  authorizeRoles("admin"),
  validate(categoryIdSchema, "params"),
  uploadImage.single("image"),
  validateImageFile,
  validate(addCategoryImageSchema, "body"),
  addCategoryImageController
);

export default router;