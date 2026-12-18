import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid category ID"
);

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),

  slug: z.preprocess(
    value => (value === '' || value == null ? undefined : value),
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional()
  ),

  description: z.string().trim().max(500).optional(),

  parent: objectIdSchema.nullable().optional(),
}).strict();

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),

  slug: z.string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),

  description: z.string().trim().max(500).optional(),

  parent: objectIdSchema.nullable().optional(),

  status: z.enum(["active", "inactive"]).optional(),
}).strict().refine(
  data => Object.keys(data).length > 0,
  "At least one field is required"
);

export const categoryIdSchema = z.object({
  categoryId: objectIdSchema,
}).strict();

export const categoryImageSchema = z.object({
  categoryId: objectIdSchema,
  type: z.enum(["banner", "main"]),
}).strict();
