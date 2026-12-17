import { ApiError } from "../utils/ApiError.js";

/**
 * Runs a Zod schema on req[property] (body, query, or params).
 * On success stores the parsed value in req.validated[property].
 * On failure returns 400 "Validation failed" with field errors.
 *
 * Example: validate(loginSchema) or validate(orderIdSchema, "params")
 */
export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new ApiError(400, "Validation failed", errors));
    }

    req.validated = {
      ...req.validated,
      [property]: result.data,
    };

    next();
  };
};
