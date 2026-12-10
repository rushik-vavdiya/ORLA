
import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

// Allow a user to access their own resource.
// Admins can access another user's resource.
export const authorizeSelfOrAdmin = (paramName = "userId") => {
  return (req, res, next) => {
    if (!req.auth) {
      return next(new ApiError(401, "Authentication required"));
    }

    const resourceUserId = req.params[paramName];

    if (!mongoose.isValidObjectId(resourceUserId)) {
      return next(new ApiError(400, "Invalid user ID"));
    }

    const isOwner =
      req.auth.userId === resourceUserId.toString();

    const isAdmin = req.auth.role === "admin";

    if (!isOwner && !isAdmin) {
      return next(new ApiError(403, "You cannot access this resource"));
    }

    next();
  };
};
