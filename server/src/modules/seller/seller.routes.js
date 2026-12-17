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

// ----- Follow stores (customer) -----
router.get("/following", authenticate, getFollowedStoresController);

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

// ----- Apply / own profile -----
router.post(
  "/apply",
  authenticate,
  validate(applyForSellerSchema),
  apply
);

router.get("/me", authenticate, getMySellerProfile);

// ----- Admin list / pending / stats -----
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

router.get(
  "/admin/dashboard",
  authenticate,
  authorizeRoles("admin"),
  getSellerDashboardStatsController
);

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

router.patch(
  "/admin/:sellerId/suspend",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  suspend
);

// ----- Approved seller workspace -----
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

// One application in full — keep AFTER /admin/pending and /admin/dashboard
// so those path segments are not parsed as a sellerId
router.get(
  "/admin/:sellerId",
  authenticate,
  authorizeRoles("admin"),
  validate(sellerIdSchema, "params"),
  getSellerByIdController
);

export default router;
