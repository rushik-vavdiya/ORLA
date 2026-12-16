import { z } from 'zod'

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID')

// Photos and videos arrive in a multipart form, so numbers come as text
// and the list of files to remove comes as a JSON list or a single value
const removeMedia = z.preprocess(value => {
  if (value === undefined || value === '') return []
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim().startsWith('[')) {
    try { return JSON.parse(value) } catch { return value }
  }
  return [value]
}, z.array(z.string().min(1).max(300)).max(10))

export const createProductReviewSchema = z.object({
  productId: objectId,
  rating: z.coerce.number().min(0.5).max(5).multipleOf(0.5),
  headline: z.string().trim().min(1).max(100).optional(),
  comment: z.string().trim().min(1).max(1000).optional()
}).strict()

export const updateProductReviewSchema = z.object({
  rating: z.coerce.number().min(0.5).max(5).multipleOf(0.5).optional(),
  headline: z.string().trim().min(1).max(100).optional(),
  comment: z.string().trim().min(1).max(1000).optional(),
  removeMedia: removeMedia.optional()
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

export const sellerProductReviewListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional()
}).strict()

export const productReviewVisibilitySchema = z.object({
  isHidden: z.boolean()
}).strict()
