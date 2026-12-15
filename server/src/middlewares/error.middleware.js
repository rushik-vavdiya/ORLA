
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../config/logger.js";

const validationErrors = (error) =>
  Object.values(error.errors ?? {}).map((item) => ({
    field: item.path,
    message: item.message,
  }));

export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = 500;
  let message = "Internal server error";
  let errors = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = Array.isArray(err.errors)
      ? err.errors
          .filter(
            (item) =>
              item &&
              typeof item.field === "string" &&
              typeof item.message === "string"
          )
          .map(({ field, message: errorMessage }) => ({
            field,
            message: errorMessage,
          }))
      : [];
  } else if (err.name === "MulterError") {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large"
        : err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT"
          ? "Too many files, or a file in the wrong field"
          : "Invalid file upload";
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = validationErrors(err);
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier";
  } else if (
    err.type === "entity.parse.failed" ||
    (err instanceof SyntaxError && err.status === 400 && "body" in err)
  ) {
    statusCode = 400;
    message = "Invalid JSON request body";
  } else if (err.type === "entity.too.large" || err.status === 413) {
    statusCode = 413;
    message = "Request body is too large";
  } else if (
    err.name === "TokenExpiredError" ||
    err.name === "JsonWebTokenError" ||
    err.name === "NotBeforeError"
  ) {
    statusCode = 401;
    message = "Invalid or expired authentication token";
  }

  const requestId = req.id;
  const log = req.log ?? logger;
  log[statusCode >= 500 ? "error" : "warn"](
    {
      err,
      requestId,
      statusCode,
      method: req.method,
      url: req.originalUrl,
    },
    "Request error"
  );

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(errors.length > 0 ? { errors } : {}),
    requestId,
  });
};
