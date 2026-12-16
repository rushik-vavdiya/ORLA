
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import User from "../modules/user/user.model.js";
import { ApiError } from "../utils/ApiError.js";

// Checks an access token and returns who it belongs to (also used by the chat socket)
export const verifyAccessToken = async (token) => {
  const decoded = jwt.verify(
    token,
    env.JWT_ACCESS_SECRET,
    {
      algorithms: ["HS256"],
      issuer: "markethub-api",
      audience: "markethub-client",
    }
  );

  if (!decoded.sub) {
    throw new ApiError(401, "Invalid authentication token");
  }

  // Fetch current account status and role from MongoDB
  const user = await User.findById(decoded.sub)
    .select("role status");

  if (!user || user.status !== "active") {
    throw new ApiError(401, "Account is unavailable");
  }

  return {
    userId: user._id.toString(),
    role: user.role,
    expiresAt: decoded.exp * 1000,
  };
};

export const authenticate = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication required");
    }

    const token = authorization.split(" ")[1];

    if (!token) {
      throw new ApiError(401, "Authentication token is missing");
    }

    const { userId, role } = await verifyAccessToken(token);

    req.auth = { userId, role };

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
