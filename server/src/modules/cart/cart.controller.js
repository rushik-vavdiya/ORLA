
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";

import {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "./cart.service.js";

// GET CART
export const getCartController = asyncHandler(
  async (req, res) => {
    const cart = await getCart(req.auth.userId);

    return sendResponse(req, res, 200, "Cart fetched successfully", cart);
  }
);

// ADD ITEM
export const addToCartController = asyncHandler(
  async (req, res) => {
    const cart = await addToCart({
      userId: req.auth.userId,
      ...req.validated.body,
    });

    return sendResponse(req, res, 200, "Item added to cart", cart);
  }
);

// UPDATE QUANTITY
export const updateCartItemController = asyncHandler(
  async (req, res) => {
    const cart = await updateCartItem({
      userId: req.auth.userId,
      itemId: req.validated.params.itemId,
      quantity: req.validated.body.quantity,
    });

    return sendResponse(req, res, 200, "Cart item updated", cart);
  }
);

// REMOVE ITEM
export const removeCartItemController = asyncHandler(
  async (req, res) => {
    const cart = await removeCartItem({
      userId: req.auth.userId,
      itemId: req.validated.params.itemId,
    });

    return sendResponse(req, res, 200, "Cart item removed", cart);
  }
);

// CLEAR CART
export const clearCartController = asyncHandler(
  async (req, res) => {
    const cart = await clearCart(req.auth.userId);

    return sendResponse(req, res, 200, "Cart cleared successfully", cart);
  }
);
