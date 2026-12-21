import { ApiError } from "../utils/ApiError.js";
import { logger } from "../config/logger.js";

/**
 * Turns a Mongoose ValidationError into [{ field, message }, ...]
 */
const getMongooseValidationErrors = (error) => {
  return Object.values(error.errors ?? {}).map((item) => ({
    field: item.path,
    message: item.message,
  }));
};

/**
 * Keeps only well-shaped field errors from ApiError.errors
 */
const getCleanFieldErrors = (errors) => {
  if (!Array.isArray(errors)) {
    return [];
  }

  return errors
    .filter(
      (item) =>
        item &&
        typeof item.field === "string" &&
        typeof item.message === "string"
    )
    .map(({ field, message: errorMessage }) => ({
      field,
      message: errorMessage,
    }));
};

/**
 * Central error handler — must be registered last in app.js.
 * Always returns: { success: false, statusCode, message, errors?, requestId }
 */
export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = 500;
  let message = "Internal server error";
  let errors = [];
  let code;

  // Step 1: map known error types to status + message
  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    errors = getCleanFieldErrors(err.errors);
  } else if (err.name === "MulterError") {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File is too large";
    } else if (
      err.code === "LIMIT_UNEXPECTED_FILE" ||
      err.code === "LIMIT_FILE_COUNT"
    ) {
      message = "Too many files, or a file in the wrong field";
    } else {
      message = "Invalid file upload";
    }
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = getMongooseValidationErrors(err);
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

  // Step 2: log (error for 5xx, warn for 4xx)
  const requestId = req.id;
  const log = req.log ?? logger;
  const logLevel = statusCode >= 500 ? "error" : "warn";

  log[logLevel](
    {
      err,
      requestId,
      statusCode,
      method: req.method,
      url: req.originalUrl,
    },
    "Request error"
  );

  // Step 3: send the standard error JSON
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(code ? { code } : {}),
    ...(errors.length > 0 ? { errors } : {}),
    requestId,
  });
};
