
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";

import { env } from "./env.js";

// Helmet security headers
export const helmetMiddleware = helmet();

// CORS configuration
const allowedOrigins = [new URL(env.FRONTEND_URL).origin];

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Request-ID",
    "X-Chat-Guest",
  ],

  optionsSuccessStatus: 204,
});

// Global API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 1000000,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  skip: (req) => req.path === "/health",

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

// Authentication-specific rate limiter
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 30,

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
