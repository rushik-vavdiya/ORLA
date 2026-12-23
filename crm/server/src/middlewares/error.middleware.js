import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";
import { logger } from "../config/logger.js";

export function notFoundMiddleware(req, res) {
  res.status(404).json({ error: { code: "not_found", message: "Route not found", details: null, requestId: req.id } });
}

/** Renders every error in the standard format { error:{ code, message, details } }. */
// eslint-disable-next-line no-unused-vars
export function errorMiddleware(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(422).json({ error: { code: "validation_failed", message: "Validation failed", details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })), requestId: req.id } });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "bad_json", message: "Invalid JSON body", details: null, requestId: req.id } });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details, requestId: req.id } });
  }
  // A malformed id in the URL (not a 24-character hex id) can never match anything: that is a plain 404, not a server fault.
  if (err?.name === "CastError") {
    const idLike = err.path === "_id" || /Id$/.test(err.path ?? "");
    return res.status(idLike ? 404 : 400).json({ error: { code: idLike ? "not_found" : "bad_request", message: idLike ? "Not found" : "Invalid value", details: null, requestId: req.id } });
  }
  logger.error({ err, requestId: req.id }, "Unhandled error");
  res.status(500).json({ error: { code: "internal_error", message: "Something went wrong", details: null, requestId: req.id } });
}
