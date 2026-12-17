import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../modules/user/user.model.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Requires a valid Bearer access token.
 * On success sets: req.auth = { userId, role }
 */
export const authenticate = async (req, res, next) => {
  try {
    // Step 1: read Authorization header
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication required");
    }

    const token = authorization.split(" ")[1];

    if (!token) {
      throw new ApiError(401, "Authentication token is missing");
    }

    // Step 2: verify JWT signature, issuer, audience, expiry
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: "markethub-api",
      audience: "markethub-client",
    });

    if (!decoded.sub) {
      throw new ApiError(401, "Invalid authentication token");
    }

    // Step 3: load current role/status from MongoDB (not only from the token)
    const user = await User.findById(decoded.sub).select("role status");

    if (!user || user.status !== "active") {
      throw new ApiError(401, "Account is unavailable");
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }

    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      return next(new ApiError(401, "Invalid or expired authentication token"));
    }

    next(error);
  }
};

/**
 * Allows only users whose role is in the given list.
 * Must run after authenticate (needs req.auth).
 *
 * Example: authorizeRoles("admin", "seller")
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.auth) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return next(new ApiError(403, "You do not have permission"));
    }

    next();
  };
};
