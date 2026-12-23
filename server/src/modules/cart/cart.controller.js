import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { crmSyncCart } from "../crm/crm.service.js";

import {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "./cart.service.js";

/** GET /cart — return the signed-in user's cart with live prices and stock flags. */
export const getCartController = asyncHandler(async (req, res) => {
  const cart = await getCart(req.auth.userId);

  return sendResponse(req, res, 200, "Cart fetched successfully", cart);
});

/** POST /cart/items — add a product (and optional variant) to the cart. */
export const addToCartController = asyncHandler(async (req, res) => {
  const cart = await addToCart({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  crmSyncCart(req.auth.userId, cart);
  return sendResponse(req, res, 200, "Item added to cart", cart);
});

/** PATCH /cart/items/:itemId — change quantity on one cart line. */
export const updateCartItemController = asyncHandler(async (req, res) => {
  const cart = await updateCartItem({
    userId: req.auth.userId,
    itemId: req.validated.params.itemId,
    quantity: req.validated.body.quantity,
  });

  crmSyncCart(req.auth.userId, cart);
  return sendResponse(req, res, 200, "Cart item updated", cart);
});

/** DELETE /cart/items/:itemId — remove one line from the cart. */
export const removeCartItemController = asyncHandler(async (req, res) => {
  const cart = await removeCartItem({
    userId: req.auth.userId,
    itemId: req.validated.params.itemId,
  });

  crmSyncCart(req.auth.userId, cart);
  return sendResponse(req, res, 200, "Cart item removed", cart);
});

/** DELETE /cart — remove every line; cart document stays for the user. */
export const clearCartController = asyncHandler(async (req, res) => {
  const cart = await clearCart(req.auth.userId);

  crmSyncCart(req.auth.userId, cart);
  return sendResponse(req, res, 200, "Cart cleared successfully", cart);
});