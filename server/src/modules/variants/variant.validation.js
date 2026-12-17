// Request shapes for seller variant APIs (strict = no extra JSON keys).
import { z } from 'zod'

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID')

export const createVariantSchema = z.object({
  productId: objectIdSchema,
  variantName: z.string().trim().min(1).max(100),
  sku: z.string().trim().min(1).max(64),
  price: z.number().int().min(0),
  comparablePrice: z.number().int().min(0),
  stock: z.number().int().min(0)
}).strict()

// PATCH body — at least one field required (see .refine below).
export const updateVariantSchema = z.object({
  variantName: z.string().trim().min(1).max(100).optional(),
  sku: z.string().trim().min(1).max(64).optional(),
  price: z.number().int().min(0).optional(),
  comparablePrice: z.number().int().min(0).optional(),
  stock: z.number().int().min(0).optional()
}).strict().refine(
  data => Object.keys(data).length > 0,
  'At least one field is required'
)

export const getVariantsQuerySchema = z.object({
  productId: objectIdSchema.optional()
}).strict()

export const variantIdSchema = z.object({
  variantId: objectIdSchema
}).strict()

export const variantImageIdSchema = z.object({
  variantId: objectIdSchema,
  imageId: objectIdSchema
}).strict()

// Photos for every variant of one color. "" is the color of size-only variants.
export const colorImageBodySchema = z.object({
  productId: objectIdSchema,
  color: z.string().trim().max(100).default('')
}).strict()

export const colorImageDeleteQuerySchema = z.object({
  productId: objectIdSchema,
  color: z.string().trim().max(100).default(''),
  publicId: z.string().trim().min(1).max(300)
}).strict()
