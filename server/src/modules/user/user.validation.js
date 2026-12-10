
import { z } from "zod";

export const registerUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
}).strict();

export const userIdSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid user ID"),
}).strict();


export const getUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(100).optional(),

  role: z.enum(["customer", "seller", "admin"]).optional(),

  status: z.enum(["active", "blocked"]).optional(),

  sortBy: z.enum(["createdAt", "name", "email"]).default("createdAt"),

  order: z.enum(["asc", "desc"]).default("desc"),
}).strict();