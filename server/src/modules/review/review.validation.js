/** Zod schemas for website reviews (multipart body for create/update) */
import { z } from 'zod'

const reviewId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid review ID')

// Multipart forms send numbers as strings; removeMedia may be JSON array or one id
const removeMedia = z.preprocess(value => {
  if (value === undefined || value === '') return []
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim().startsWith('[')) {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }
  return [value]
}, z.array(z.string().min(1).max(300)).max(10))

export const createReviewSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5),
    message: z.string().trim().min(1)
  })
  .strict()

export const updateReviewSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    message: z.string().trim().min(1).optional(),
    removeMedia: removeMedia.optional()
  })
  .strict()
  .refine(data => Object.keys(data).length > 0, 'At least one field is required')

export const reviewVisibilitySchema = z
  .object({
    isHidden: z.boolean()
  })
  .strict()

export const reviewIdSchema = z
  .object({
    reviewId
  })
  .strict()