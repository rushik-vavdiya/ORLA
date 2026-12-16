
import { Router } from "express";
import { requireApprovedSeller } from "../../middlewares/seller.middleware.js";
import {
  upload as uploadImage,
  validateImageFile,
} from "../../middlewares/upload.middleware.js";

import {
  apply,
  getMySellerProfile,
  getPending,
  getSellersController,
  getSellerByIdController,
  approve,
  reject,
  getSellerWorkspace,
  suspend,
  getSellerDashboardStatsController,
  getMySellerDashboardController,
  getMySellerFollowersController,
  updateSellerLogoController,
  updateSellerProfileImageController,
  followSellerController,
  unfollowSellerController,
  getFollowedStoresController,
} from "./seller.controller.js";

import {
  applyForSellerSchema,
  getSellerFollowersQuerySchema,
  getSellersQuerySchema,
  rejectSellerSchema,
  sellerIdSchema,
} from "./seller.validation.js";

import { validate } from "../../middlewares/validate.middleware.js";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";

const router = Router();

router.get(
  "/following",
  authenticate,
  getFollowedStoresController
);

router.post(
  "/:sellerId/follow",
  authenticate,
  validate(sellerIdSchema, "params"),
  followSellerController
);

router.delete(
  "/:sellerId/follow",
  authenticate,
  validate(sellerIdSchema, "params"),
  unfollowSellerController
);

// Authenticated user: apply for seller account
router.post(
  "/apply",
  authenticate,
  validate(applyForSellerSchema),
  apply
);

// Authenticated user: get own seller profile
router.get(
  "/me",
  authenticate,
  getMySellerProfile
);

// Admin: view pending applications
router.get(
  "/admin",
  authenticate,
  authorizeRoles("admin"),
  validate(getSellersQuerySchema, "query"),
  getSellersController
);

router.get(
  "/admin/pending",
  authenticate,
  authorizeRoles("admin"),
  getPending
);

// Admin: approve seller
router.patch(
  "/admin/:sellerId/approve",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  approve
);

router.patch(
  "/admin/:sellerId/reject",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  validate(rejectSellerSchema),
  reject
);

router.get(
  "/workspace",
  authenticate,
  requireApprovedSeller,
  getSellerWorkspace
);

router.get(
  "/dashboard",
  authenticate,
  requireApprovedSeller,
  getMySellerDashboardController
);

router.get(
  "/followers",
  authenticate,
  requireApprovedSeller,
  validate(getSellerFollowersQuerySchema, "query"),
  getMySellerFollowersController
);

router.patch(
  "/admin/:sellerId/suspend",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  suspend
);

router.get(
  "/admin/dashboard",
  authenticate,
  authorizeRoles("admin"),
  getSellerDashboardStatsController
);



router.patch(
  "/logo",
  authenticate,
  requireApprovedSeller,
  uploadImage.single("logo"),
  validateImageFile,
  updateSellerLogoController
);

router.patch(
  "/profile-image",
  authenticate,
  requireApprovedSeller,
  uploadImage.single("profileImage"),
  validateImageFile,
  updateSellerProfileImageController
);

// Admin: one application in full. Kept after the other /admin/... GET routes,
// so "pending" and "dashboard" are not read as a seller ID.
router.get(
  "/admin/:sellerId",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  getSellerByIdController
);

export default router;
