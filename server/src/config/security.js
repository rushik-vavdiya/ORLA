import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { env } from "./env.js";

// ----- Named constants (same values as before) -----
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const GLOBAL_API_RATE_LIMIT = 1000000;
const AUTH_RATE_LIMIT = 30;

/**
 * Security HTTP headers (Helmet).
 */
export const helmetMiddleware = helmet();

// Only the configured frontend origin may send credentialed requests
const allowedOrigins = [new URL(env.FRONTEND_URL).origin];

/**
 * CORS: allows the frontend origin with cookies (credentials: true).
 */
export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Step 1: no Origin header (same-origin / tools) → allow
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Step 2: unknown origin → deny (browser blocks the response)
    return callback(null, false);
  },

  credentials: true,

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],

  optionsSuccessStatus: 204,
});

/**
 * Global API rate limiter (all routes except /health).
 */
export const apiLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: GLOBAL_API_RATE_LIMIT,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  skip: (req) => req.path === "/health" || req.path.startsWith("/flags"),

  handler: (req, res) => {
    req.log.warn(
      {
        ip: req.ip,
        path: req.originalUrl,
      },
      "API rate limit exceeded"
    );

    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
      requestId: req.id,
    });
  },
});

/**
 * OTP and email routes (verify email, resend code, forgot / reset password):
 * stops code guessing and email spam. Counts every request.
 */
export const otpLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      statusCode: 429,
      code: "TOO_MANY_REQUESTS",
      message: "Too many requests. Please try again later.",
      requestId: req.id,
    });
  },
});

/**
 * Stricter rate limiter for login / register / refresh (failed attempts only).
 */
export const authLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: AUTH_RATE_LIMIT,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,

  handler: (req, res) => {
    req.log.warn(
      {
        ip: req.ip,
        path: req.originalUrl,
      },
      "Authentication rate limit exceeded"
    );

    res.status(429).json({
      success: false,
      message: "Too many login attempts. Try again later.",
      requestId: req.id,
    });
  },
});
