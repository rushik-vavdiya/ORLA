import { z } from "zod";

/** Body for POST /wishlist */
export const addWishlistItemSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
  })
  .strict();

/** URL param for DELETE /wishlist/:productId */
export const wishlistProductIdSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
  })
  .strict();

/** Query for GET /wishlist/admin */
export const getAllWishlistsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict();