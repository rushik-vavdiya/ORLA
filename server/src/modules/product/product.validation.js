import { z } from "zod";

const objectIdSchema = z.string().regex(
  /^[0-9a-fA-F]{24}$/,
  "Invalid ID"
);
const categoriesQuerySchema = z.preprocess(
  value => {
    if (typeof value === "string") {
      return value.split(",").map(category => category.trim()).filter(Boolean);
    }

    return value;
  },
  z.array(objectIdSchema).optional()
);

export const createProductSchema = z.object({
  title: z.string().trim().min(2).max(200),

  slug: z.preprocess(
    value => (value === '' || value == null ? undefined : value),
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional()
  ),

  description: z.string().trim().min(1).max(10000),

  categories: z.array(objectIdSchema).min(1).max(10),

  // The product's own price and stock. If the product has variants (see the
  // variants module) these are updated from them automatically.
  sku: z.string().trim().min(1).max(64).optional(),
  pricePaise: z.number().int().min(0),
  compareAtPricePaise: z.number().int().min(0).nullable().optional(),
  stockQuantity: z.number().int().min(0).optional(),
}).strict();

export const updateProductSchema = createProductSchema
  .partial()
  .refine(
    data => Object.keys(data).length > 0,
    "At least one field is required"
  );

export const productStatusSchema = z.object({
  status: z.enum(["draft", "active", "archived"]),
}).strict();

export const getSellerProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  stock: z.enum(['low', 'out']).optional(),
}).strict();

export const getAllProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  categories: categoriesQuerySchema,
  category: z.string().trim().min(1).max(300).optional(), // path, slug or name
  search: z.string().trim().min(1).max(100).optional(),
  seller: z.string().trim().min(1).max(500).optional(),
  minPrice: z.coerce.number().finite().min(0).optional(),
  maxPrice: z.coerce.number().finite().min(0).optional(),
  inStock: z.enum(["true", "false"]).optional(),
  sortBy: z.enum(["publishedAt", "price", "rating"]).default("publishedAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
}).strict().refine(
  ({ minPrice, maxPrice }) =>
    minPrice == null || maxPrice == null || minPrice <= maxPrice,
  {
    message: "Minimum price cannot exceed maximum price",
    path: ["maxPrice"],
  }
);

export const addProductImageSchema = z.object({
  altText: z.string().trim().max(150).optional(),
}).strict();

export const productIdSchema = z.object({
  productId: objectIdSchema,
}).strict();

export const productSlugSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
}).strict();
