
import { z } from "zod";

const storeAddressSchema = z.object({
  addressLine1: z.string().trim().min(1).max(200),
  addressLine2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100).optional().default(""),
  postalCode: z.string().trim().max(20).optional().default(""),
  country: z.string().trim().min(2).max(100),
}).strict();

export const applyForSellerSchema = z.object({
  storeName: z.string().trim().min(2).max(100),

  storeSlug: z.string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

  sellerType: z.enum(["individual", "boutique", "brand"]).optional(),

  storeAddress: storeAddressSchema.optional(),

  description: z.string().trim().max(1000).optional().default(""),
}).strict();

export const sellerIdSchema = z.object({
  sellerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid seller ID"),
});

export const rejectSellerSchema = z.object({
  reason: z.string({ error: "Please give a reason for rejecting" })
    .trim()
    .min(10, "Reason must be at least 10 characters")
    .max(500, "Reason cannot exceed 500 characters"),
}).strict();

export const getSellersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  approvalStatus: z.enum(["pending", "approved", "rejected", "suspended"]).optional(),
  sortBy: z.enum(["createdAt", "storeName", "approvalStatus"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
}).strict();

export const getSellerFollowersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
}).strict();
