import { z } from "zod";

const emailField = z.string().trim().email().max(254);

/** Body for POST /auth/google */
export const googleLoginSchema = z
  .object({
    credential: z.string().min(1).max(4096),
  })
  .strict();

/** Body for POST /auth/login */
export const loginSchema = z
  .object({
    email: emailField,
    password: z.string().min(1).max(128),
  })
  .strict();

/** Body for POST /auth/forgot-password */
export const forgotPasswordSchema = z
  .object({
    email: emailField,
  })
  .strict();

/** Body for POST /auth/verify-reset-otp */
export const verifyResetOtpSchema = z
  .object({
    email: emailField,
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  })
  .strict();

/** Body for POST /auth/reset-password */
export const resetPasswordSchema = z
  .object({
    email: emailField,
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string().min(1).max(128),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password and confirm password do not match",
    path: ["confirmPassword"],
  });
