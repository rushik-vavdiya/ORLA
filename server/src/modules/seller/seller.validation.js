import { z } from "zod";

const storeAddressSchema = z
  .object({
    addressLine1: z.string().trim().min(1).max(200),
    addressLine2: z.string().trim().max(200).optional().default(""),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().max(100).optional().default(""),
    postalCode: z.string().trim().max(20).optional().default(""),
    country: z.string().trim().min(2).max(100),
  })
  .strict();

/** Body for POST /sellers/apply */
export const applyForSellerSchema = z
  .object({
    storeName: z.string().trim().min(2).max(100),
    storeSlug: z.preprocess(
      value => (value === '' || value == null ? undefined : value),
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .optional()
    ),
    sellerType: z.enum(["individual", "boutique", "brand"]).optional(),
    contactName: z.string().trim().min(2).max(80),
    contactPhone: z
      .string()
      .trim()
      .min(8)
      .max(20)
      .regex(/^[0-9+\-\s()]{8,20}$/, "Invalid phone number"),
    contactEmail: z.string().trim().email().max(254),
    storeAddress: storeAddressSchema.optional(),
    description: z.string().trim().max(1000).optional().default(""),
  })
  .strict();

/** Params with sellerId */
export const sellerIdSchema = z.object({
  sellerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid seller ID"),
});

/** Body for PATCH /sellers/admin/:sellerId/reject */
export const rejectSellerSchema = z
  .object({
    reason: z
      .string({ error: "Please give a reason for rejecting" })
      .trim()
      .min(10, "Reason must be at least 10 characters")
      .max(500, "Reason cannot exceed 500 characters"),
  })
  .strict();

/** Query for GET /sellers/admin */
export const getSellersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    approvalStatus: z
      .enum(["pending", "approved", "rejected", "suspended"])
      .optional(),
    sortBy: z
      .enum(["createdAt", "storeName", "approvalStatus"])
      .default("createdAt"),
    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

/** Query for GET /sellers/followers */
export const getSellerFollowersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
  })
  .strict();
