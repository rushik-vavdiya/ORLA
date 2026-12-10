import { z } from "zod";

export const addToCartSchema = z.object({
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/),

  variantId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),

  quantity: z.number().int().min(1).max(99),
});

export const cartItemIdSchema = z.object({
  itemId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid cart item ID"),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(99),
});