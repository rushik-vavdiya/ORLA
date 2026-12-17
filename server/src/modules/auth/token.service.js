import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { env } from "../../config/env.js";

/**
 * Builds a short-lived JWT the client sends on each API request.
 * Payload: { role }, subject = user id, issuer/audience fixed.
 */
export const generateAccessToken = (user) => {
  const payload = { role: user.role };

  const signOptions = {
    subject: user._id.toString(),
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: "markethub-api",
    audience: "markethub-client",
    algorithm: "HS256",
  };

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, signOptions);
};

/**
 * Creates a long random string used as the refresh token (cookie value).
 * Only a hash of this is stored in MongoDB.
 */
export const generateRefreshToken = () => {
  return randomBytes(64).toString("hex");
};

/**
 * SHA-256 hash of the raw refresh token for safe storage.
 */
export const hashRefreshToken = (rawToken) => {
  return createHash("sha256").update(rawToken).digest("hex");
};

/**
 * Expiry date for a new refresh session (now + REFRESH_TOKEN_EXPIRES_DAYS).
 */
export const getRefreshTokenExpiry = () => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_EXPIRES_DAYS);
  return expiresAt;
};
