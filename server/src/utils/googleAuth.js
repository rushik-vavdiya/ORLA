import googleClient from "../config/google.config.js";
import { env } from "../config/env.js";
import { ApiError } from "./ApiError.js";

/**
 * Verifies a Google ID token (signature, audience, expiry).
 * Returns only the profile fields this app needs.
 *
 * Gets: credential — Google ID token string from the client
 * Returns: { googleId, name, email }
 * Throws: ApiError if Google login is off, token is bad, or email is unverified
 */
const verifyGoogleToken = async (credential) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new ApiError(503, "Google login is not configured");
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Invalid Google token");
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new ApiError(401, "Your Google email is not verified");
  }

  return {
    googleId: payload.sub,
    name: payload.name || "",
    email: payload.email.toLowerCase(),
  };
};

export default verifyGoogleToken;
