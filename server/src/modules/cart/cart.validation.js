import { z } from "zod";

/** Body for POST /cart/items */
export const addToCartSchema = z.object({
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/),

  variantId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),

  quantity: z.number().int().min(1).max(99),
});

/** URL param for cart line routes */
export const cartItemIdSchema = z.object({
  itemId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid cart item ID"),
});

/** Body for PATCH /cart/items/:itemId */
export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(99),
});