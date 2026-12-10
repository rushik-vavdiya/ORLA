import { z } from 'zod'

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID')

export const createProductReviewSchema = z.object({
  productId: objectId,
  rating: z.number().min(0.5).max(5).multipleOf(0.5),
  headline: z.string().trim().min(1).max(100).optional(),
  comment: z.string().trim().min(1).max(1000).optional()
}).strict()

export const updateProductReviewSchema = z.object({
  rating: z.number().min(0.5).max(5).multipleOf(0.5).optional(),
  headline: z.string().trim().min(1).max(100).optional(),
  comment: z.string().trim().min(1).max(1000).optional()
}).strict().refine(
  data => Object.keys(data).length > 0,
  'At least one field is required'
)

export const productReviewIdSchema = z.object({
  reviewId: objectId
}).strict()

export const productIdSchema = z.object({
  productId: objectId
}).strict()
