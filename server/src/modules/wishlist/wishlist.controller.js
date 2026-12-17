import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";

import {
  addToWishlist,
  clearWishlist,
  getAllWishlists,
  getWishlist,
  removeFromWishlist,
} from "./wishlist.service.js";

/** GET /wishlist/admin — paginated wishlists for every user (admin only). */
export const getAllWishlistsController = asyncHandler(async (req, res) => {
  const result = await getAllWishlists(req.validated.query);

  return sendResponse(req, res, 200, "Wishlists fetched successfully", result);
});

/** GET /wishlist — current user's saved products. */
export const getWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await getWishlist(req.auth.userId);

  return sendResponse(req, res, 200, "Wishlist fetched successfully", wishlist);
});

/** DELETE /wishlist — remove all wishlist rows for the current user. */
export const clearWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await clearWishlist(req.auth.userId);

  return sendResponse(req, res, 200, "Wishlist cleared successfully", wishlist);
});

/** POST /wishlist — save one active product (idempotent if already saved). */
export const addToWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await addToWishlist({
    userId: req.auth.userId,
    productId: req.validated.body.productId,
  });

  return sendResponse(req, res, 200, "Product added to wishlist", wishlist);
});

/** DELETE /wishlist/:productId — drop one product from the wishlist. */
export const removeFromWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await removeFromWishlist({
    userId: req.auth.userId,
    productId: req.validated.params.productId,
  });

  return sendResponse(req, res, 200, "Product removed from wishlist", wishlist);
});