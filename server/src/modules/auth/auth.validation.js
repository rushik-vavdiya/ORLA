import { z } from "zod";
import { SIGNUP_ROLES, ROLES } from "../../config/roles.js";

// ---------- Reusable field rules (also used by the user module) ----------
export const emailField = z.string().trim().toLowerCase().email("Enter a valid email");

export const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const nameField = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name must be at most 80 characters");

// Accepts "+91 98765-43210" and stores "+919876543210"
export const phoneField = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?[1-9]\d{9,14}$/, "Enter a valid phone number"));

const otpField = z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits");

// ---------- Request bodies ----------
export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  // Admins are never created from the sign-up form (see scripts/create-admin.js)
  role: z.enum(SIGNUP_ROLES).default(ROLES.CUSTOMER),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required"),
});

export const emailOnlySchema = z.object({ email: emailField });

export const verifyEmailSchema = z.object({ email: emailField, otp: otpField });

export const resetPasswordSchema = z.object({
  email: emailField,
  otp: otpField,
  password: passwordField,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordField,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ["newPassword"],
    message: "New password must be different",
  });
