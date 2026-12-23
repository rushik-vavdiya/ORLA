import { z } from "zod";
import { identifierSchema } from "../contacts/contact.validation.js";

/** Rejects keys that start with "$" or contain "." and caps depth, so properties are safe to store. */
function safeProps(value, depth = 0) {
  if (depth > 4) return false;
  if (Array.isArray(value)) return value.length <= 200 && value.every((v) => safeProps(v, depth + 1));
  if (value && typeof value === "object") return Object.entries(value).every(([k, v]) => !k.startsWith("$") && !k.includes(".") && k.length <= 100 && safeProps(v, depth + 1));
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

export const trackEventSchema = z.object({
  type: z.string().trim().regex(/^[a-zA-Z0-9_.:-]{1,64}$/, "Event type may use letters, digits and _ . : -"),
  contact: identifierSchema,
  properties: z.record(z.string(), z.unknown()).default({})
    .refine(safeProps, "Properties contain a forbidden key ($ or .) or are nested too deeply")
    .refine((p) => JSON.stringify(p).length <= 10_000, "Properties exceed 10KB"),
  occurredAt: z.coerce.date().max(new Date(Date.now() + 5 * 60_000), "occurredAt is in the future").optional(),
  traits: z.object({ firstName: z.string().max(100).optional(), lastName: z.string().max(100).optional() }).strict().optional(),
}).strict();

export const idempotencyKey = z.string().trim().min(8).max(128).regex(/^[A-Za-z0-9_.:-]+$/);
