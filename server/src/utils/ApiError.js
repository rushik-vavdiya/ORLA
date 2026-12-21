/**
 * App-level error with an HTTP status code.
 * Controllers and services throw this; error.middleware turns it into JSON.
 *
 * @param {number} statusCode - HTTP status (401, 404, 500, ...)
 * @param {string} message - Message shown to the client (keep stable for the frontend)
 * @param {Array|Object} errors - Optional field errors from validation, or
 *   { code, errors } (auth module style). `code` is a short name the frontend
 *   can check, e.g. "TOKEN_EXPIRED" or "EMAIL_NOT_VERIFIED".
 * @param {boolean} isOperational - true = expected business error; false = unexpected bug
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = [], isOperational = true) {
    super(message);
    const options = Array.isArray(errors) ? { errors } : errors || {};
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = options.code;
    this.errors = options.errors || [];
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}
