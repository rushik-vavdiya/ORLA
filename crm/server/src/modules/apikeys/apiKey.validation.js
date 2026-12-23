import { z } from "zod";
import { PUBLISHABLE_SCOPES, isValidScope } from "./scopes.js";

const origin = z.string().url().transform((u) => new URL(u).origin);
const ip = z.string().regex(/^[0-9a-fA-F:.]+(\/\d{1,2})?$/, "Invalid IP or CIDR");

export const createKeySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    kind: z.enum(["secret", "publishable"]).default("secret"),
    environment: z.enum(["live", "test"]).default("live"),
    scopes: z.array(z.string().refine(isValidScope, "Unknown scope")).min(1).max(30),
    ipAllowlist: z.array(ip).max(50).default([]),
    allowedOrigins: z.array(origin).max(50).default([]),
    expiresAt: z.coerce.date().refine((d) => d > new Date(), "Expiry must be in the future").optional(),
    rateLimitPerMin: z.number().int().min(1).max(100000).default(600),
  })
  .superRefine((v, ctx) => {
    if (v.kind !== "publishable") return;
    if (v.scopes.some((s) => !PUBLISHABLE_SCOPES.includes(s)))
      ctx.addIssue({ code: "custom", path: ["scopes"], message: `Publishable keys only allow ${PUBLISHABLE_SCOPES.join(", ")}` });
    if (!v.allowedOrigins.length)
      ctx.addIssue({ code: "custom", path: ["allowedOrigins"], message: "Publishable keys need at least one allowed origin" });
  });

export const rotateSchema = z.object({ graceMinutes: z.number().int().min(0).max(60 * 24 * 30).default(60 * 24) });
