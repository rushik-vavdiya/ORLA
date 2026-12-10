import { z } from 'zod'

const reviewId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid review ID')

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(1),
  images: z.array(z.string()).optional(),
  video: z.string().optional()
}).strict()

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  message: z.string().trim().min(1).optional(),
  images: z.array(z.string()).optional(),
  video: z.string().optional()
}).strict().refine(
  data => Object.keys(data).length > 0,
  'At least one field is required'
)

export const reviewVisibilitySchema = z.object({
  isHidden: z.boolean()
}).strict()

export const reviewIdSchema = z.object({
  reviewId
}).strict()
