import { z } from "zod";

/** Body for POST /users/register */
export const registerUserSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128),
  })
  .strict();

/** Params for admin block/unblock */
export const userIdSchema = z
  .object({
    userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid user ID"),
  })
  .strict();

/** Query for GET /users/admin */
export const getUsersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    role: z.enum(["customer", "seller", "admin", "delivery"]).optional(),
    status: z.enum(["active", "blocked"]).optional(),
    sortBy: z.enum(["createdAt", "name", "email"]).default("createdAt"),
    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

/** Body for PATCH /users/me/password */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .max(128),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128),
    confirmPassword: z.string().min(1).max(128),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirm password do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from the current password",
    path: ["newPassword"],
  });

/** Body for PATCH /users/me */
export const updateUserProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
  })
  .strict();
