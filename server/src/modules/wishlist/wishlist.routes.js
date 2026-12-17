import { Router } from "express";

import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  addWishlistItemSchema,
  getAllWishlistsQuerySchema,
  wishlistProductIdSchema,
} from "./wishlist.validation.js";

import {
  addToWishlistController,
  clearWishlistController,
  getAllWishlistsController,
  getWishlistController,
  removeFromWishlistController,
} from "./wishlist.controller.js";

const router = Router();

// Every wishlist route needs a signed-in user.
router.use(authenticate);

// GET /api/v1/wishlist/admin — admin lists all wishlist rows (paginated)
router.get(
  "/admin",
  authorizeRoles("admin"),
  validate(getAllWishlistsQuerySchema, "query"),
  getAllWishlistsController
);

// GET /api/v1/wishlist
router.get("/", getWishlistController);

// POST /api/v1/wishlist
router.post("/", validate(addWishlistItemSchema, "body"), addToWishlistController);

// DELETE /api/v1/wishlist — clear current user's wishlist
router.delete("/", clearWishlistController);

// DELETE /api/v1/wishlist/:productId
router.delete(
  "/:productId",
  validate(wishlistProductIdSchema, "params"),
  removeFromWishlistController
);

export default router;