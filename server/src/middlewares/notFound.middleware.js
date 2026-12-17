import { ApiError } from "../utils/ApiError.js";

/**
 * Runs when no route matched the request.
 * Passes a 404 ApiError into error.middleware.
 */
export const notFoundMiddleware = (req, res, next) => {
  next(new ApiError(404, "Route not found"));
};
