import { z } from "zod";
import { upsertContactSchema } from "../contacts/contact.validation.js";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const dealFields = {
  title: z.string().trim().min(1).max(200),
  value: z.number().min(0).max(1e12),
  currency: z.string().trim().length(3).toUpperCase(),
  contactId: oid, companyId: oid, ownerId: oid,
  expectedCloseDate: z.coerce.date().nullable(),
};

export const createDealSchema = z.object({ ...dealFields, pipelineId: oid, stageId: oid, position: z.number() })
  .partial({ value: true, currency: true, contactId: true, companyId: true, ownerId: true, expectedCloseDate: true, pipelineId: true, stageId: true, position: true }).strict();

/** Public API: contact may be given inline as { email | externalId, ...traits } */
export const publicDealSchema = createDealSchema.extend({ contact: upsertContactSchema.optional() }).strict();

export const patchDealSchema = z.object(dealFields).partial().strict();
export const moveDealSchema = z.object({ stageId: oid, lostReason: z.string().trim().min(1).max(200).optional(), position: z.number().optional() }).strict();

export const listDealsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional(), q: z.string().trim().max(100).optional(),
  pipelineId: oid.optional(), stageId: oid.optional(), contactId: oid.optional(), ownerId: oid.optional(), status: z.enum(["open", "won", "lost"]).optional(),
}).strict();

const stage = z.object({ id: oid.optional(), _id: oid.optional(), name: z.string().trim().min(1).max(60), probability: z.number().min(0).max(100), kind: z.enum(["open", "won", "lost"]) }).strict()
  // the API returns stage ids as `id`; accept it back and store it as _id
  .transform(({ id, ...s }) => (id ? { ...s, _id: id } : s));
export const pipelineSchema = z.object({
  name: z.string().trim().min(1).max(80), isDefault: z.boolean(), rotDays: z.number().int().min(1).max(365),
  stages: z.array(stage).min(2).max(15), lostReasons: z.array(z.string().trim().min(1).max(80)).max(30),
}).partial({ isDefault: true, rotDays: true, lostReasons: true }).strict();
export const patchPipelineSchema = pipelineSchema.partial().strict();
export const pipelineQuery = z.object({ pipelineId: oid }).strict();
export const forecastQuery = z.object({ pipelineId: oid.optional() }).strict();
