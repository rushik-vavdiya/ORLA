/** Validates req.body (or query) against a zod schema and replaces it with the parsed value. */
export const validate = (schema, source = "body") => (req, res, next) => {
  try {
    const parsed = schema.parse(req[source]);
    if (source === "query") Object.defineProperty(req, "query", { value: parsed, writable: true });
    else req[source] = parsed;
    next();
  } catch (e) { next(e); }
};
