import { Router } from "express";

import {
  createCategoryController,
  getCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
  uploadCategoryImageController,
  deleteCategoryImageController,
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
  categoryImageSchema,
} from "./category.validation.js";

import { cacheResponse } from "../../middlewares/cache.middleware.js";

const router = Router();

// Public routes
router.get("/", cacheResponse, getCategoriesController);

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

// Banner and main image (:type is "banner" or "main")
router.put(
  "/:categoryId/images/:type",
  authenticate,
  authorizeRoles("admin"),
  validate(categoryImageSchema, "params"),
  uploadImage.single("image"),
  validateImageFile,
  uploadCategoryImageController
);

router.delete(
  "/:categoryId/images/:type",
  authenticate,
  authorizeRoles("admin"),
  validate(categoryImageSchema, "params"),
  deleteCategoryImageController
);

export default router;