import { randomUUID } from "node:crypto";
import { ApiResponse } from "./ApiResponse.js";

/**
 * Sends a successful JSON response in the project’s standard shape.
 *
 * Gets: Express req/res, HTTP status, message, optional data
 * Returns: res.json({ success, statusCode, message, data?, requestId })
 */
export const sendResponse = (
  req,
  res,
  statusCode = 200,
  message = "Success",
  data
) => {
  const requestId = req.id ?? randomUUID();

  // If pino-http did not set an id yet, still expose one on the response
  if (!req.id) {
    res.setHeader("X-Request-ID", requestId);
  }

  return res
    .status(statusCode)
    .json({ ...new ApiResponse(statusCode, message, data), requestId });
};
