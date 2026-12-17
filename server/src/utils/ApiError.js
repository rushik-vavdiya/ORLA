/**
 * App-level error with an HTTP status code.
 * Controllers and services throw this; error.middleware turns it into JSON.
 *
 * @param {number} statusCode - HTTP status (401, 404, 500, ...)
 * @param {string} message - Message shown to the client (keep stable for the frontend)
 * @param {Array} errors - Optional field errors from validation
 * @param {boolean} isOperational - true = expected business error; false = unexpected bug
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = [], isOperational = true) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}
