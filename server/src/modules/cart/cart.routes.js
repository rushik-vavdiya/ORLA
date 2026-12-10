
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  addToCartSchema,
  updateCartItemSchema,
  cartItemIdSchema,
} from "./cart.validation.js";

import {
  getCartController,
  addToCartController,
  updateCartItemController,
  removeCartItemController,
  clearCartController,
} from "./cart.controller.js";

const router = Router();

// All cart routes require authentication.
router.use(authenticate);

// GET /api/v1/cart
router.get("/", getCartController);

// POST /api/v1/cart/items
router.post(
  "/items",
  validate(addToCartSchema, "body"),
  addToCartController
);

// PATCH /api/v1/cart/items/:itemId
router.patch(
  "/items/:itemId",
  validate(cartItemIdSchema, "params"),
  validate(updateCartItemSchema, "body"),
  updateCartItemController
);

// DELETE /api/v1/cart/items/:itemId
router.delete(
  "/items/:itemId",
  validate(cartItemIdSchema, "params"),
  removeCartItemController
);

// DELETE /api/v1/cart
router.delete("/", clearCartController);

export default router;
