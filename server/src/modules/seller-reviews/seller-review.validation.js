/** Zod schemas for seller (store) reviews — JSON body only, no media */
import { z } from 'zod'

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID')
const rating = z.coerce.number().min(0.5).max(5).multipleOf(0.5)

export const sellerIdSchema = z
  .object({
    sellerId: objectId
  })
  .strict()

export const sellerReviewIdSchema = z
  .object({
    reviewId: objectId
  })
  .strict()

export const sellerReviewListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional()
  })
  .strict()

export const sellerReviewVisibilitySchema = z
  .object({
    isHidden: z.boolean()
  })
  .strict()

export const createSellerReviewSchema = z
  .object({
    sellerId: objectId,
    rating,
    headline: z.string().trim().max(100).optional(),
    comment: z.string().trim().min(1).max(1000)
  })
  .strict()

export const updateSellerReviewSchema = z
  .object({
    rating: rating.optional(),
    headline: z.string().trim().max(100).optional(),
    comment: z.string().trim().min(1).max(1000).optional()
  })
  .strict()
  .refine(data => Object.keys(data).length > 0, 'At least one field is required')