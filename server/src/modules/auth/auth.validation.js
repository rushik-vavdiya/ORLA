import { z } from 'zod'

const emailField = z.string().trim().email().max(254)

export const googleLoginSchema = z
  .object({
    credential: z.string().min(1).max(4096)
  })
  .strict()

export const loginSchema = z
  .object({
    email: emailField,
    password: z.string().min(1).max(128)
  })
  .strict()

export const forgotPasswordSchema = z
  .object({
    email: emailField
  })
  .strict()

export const verifyResetOtpSchema = z
  .object({
    email: emailField,
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits')
  })
  .strict()

export const resetPasswordSchema = z
  .object({
    email: emailField,
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(1).max(128)
  })
  .strict()
  .refine(data => data.password === data.confirmPassword, {
    message: 'Password and confirm password do not match',
    path: ['confirmPassword']
  })
