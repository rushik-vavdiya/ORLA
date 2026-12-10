import { randomUUID } from "node:crypto";
import { ApiResponse } from "./ApiResponse.js";

export const sendResponse = (
  req,
  res,
  statusCode = 200,
  message = "Success",
  data
) => {
  const requestId = req.id ?? randomUUID();

  if (!req.id) {
    res.setHeader("X-Request-ID", requestId);
  }

  return res
    .status(statusCode)
    .json({ ...new ApiResponse(statusCode, message, data), requestId });
};
