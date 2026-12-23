/** Base error: every API failure is thrown as an AppError and rendered as { error:{ code, message, details } }. */
export class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export class BadRequestError extends AppError { constructor(m = "Bad request", d) { super(400, "bad_request", m, d); } }
export class ValidationError extends AppError { constructor(d, m = "Validation failed") { super(422, "validation_failed", m, d); } }
export class UnauthorizedError extends AppError { constructor(m = "Authentication required") { super(401, "unauthorized", m); } }
export class ForbiddenError extends AppError { constructor(m = "Forbidden") { super(403, "forbidden", m); } }
export class NotFoundError extends AppError { constructor(m = "Not found") { super(404, "not_found", m); } }
export class ConflictError extends AppError { constructor(m = "Conflict", d) { super(409, "conflict", m, d); } }
export class RateLimitError extends AppError { constructor(m = "Too many requests") { super(429, "rate_limited", m); } }
