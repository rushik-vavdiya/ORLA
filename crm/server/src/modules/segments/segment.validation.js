import { z } from "zod";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const rule = z.object({ field: z.string().max(100), operator: z.string().max(40), value: z.unknown().optional() }).strict();
// Recursive group. Structure is checked here, field/operator/value rules by compileFilter.
export const filterSchema = z.lazy(() => z.object({ op: z.enum(["and", "or"]), rules: z.array(z.union([rule, filterSchema])).max(50) }).strict());

export const segmentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["dynamic", "static"]).default("dynamic"),
  filter: filterSchema.optional(),
}).strict().refine((s) => s.kind === "static" || s.filter, { message: "Dynamic segments need a filter", path: ["filter"] });
export const patchSegmentSchema = z.object({ name: z.string().trim().min(1).max(120), filter: filterSchema }).partial().strict();
export const previewSchema = z.object({ filter: filterSchema }).strict();
export const membersSchema = z.object({ contactIds: z.array(oid).min(1).max(1000) }).strict();
export const memberListQuery = z.object({ limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional() }).strict();
