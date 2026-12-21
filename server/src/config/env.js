import "dotenv/config";
import { z } from "zod";

/**
 * Validates process.env at startup.
 * If a required variable is missing or invalid, the process exits.
 * Export: `env` — typed, safe values used everywhere else.
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  JWT_ACCESS_SECRET: z.string().min(32),
  // Optional: server still starts without Google login configured
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  FRONTEND_URL: z.string().url(),
  // Address printed in the label QR when it differs from FRONTEND_URL
  LABEL_SITE_URL: z.string().url().optional(),
  COOKIE_SAME_SITE: z.enum(["strict", "lax", "none"]).default("lax"),
  // Short-lived API token; the refresh cookie silently renews it
  JWT_ACCESS_EXPIRES_IN: z.string().default("1h"),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  MAIL_HOST: z.string().min(1).optional(),
  MAIL_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  MAIL_PASSWORD: z.string().min(1).optional(),
  MAIL_FROM_EMAIL: z.string().email().optional(),
  MAIL_FROM_NAME: z.string().min(1).default("ORLA"),
  // true = print emails (OTP codes) in the terminal instead of sending them
  MAIL_LOG_ONLY: z.stringbool().default(false),
  // How long an email verification / password reset code works
  OTP_EXPIRES_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  // Razorpay optional — payment APIs need both when used
  RAZORPAY_KEY_ID: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().min(1).optional()
  ),
  RAZORPAY_KEY_SECRET: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().min(1).optional()
  ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment variables:", parsedEnv.error.format());
  process.exit(1);
}

export const env = parsedEnv.data;
export const isProduction = env.NODE_ENV === "production";
