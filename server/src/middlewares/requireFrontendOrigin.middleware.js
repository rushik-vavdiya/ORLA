import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const frontendOrigin = new URL(env.FRONTEND_URL).origin;

/**
 * Allows the request only if Origin matches FRONTEND_URL.
 * Used on cookie-sensitive auth routes (refresh / logout).
 */
export const requireFrontendOrigin = (req, res, next) => {
  if (req.get("origin") !== frontendOrigin) {
    return next(new ApiError(403, "Request origin is not allowed"));
  }

  return next();
};
