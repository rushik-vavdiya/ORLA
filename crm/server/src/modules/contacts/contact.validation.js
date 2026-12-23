import { z } from "zod";
import { LIFECYCLE } from "./contact.model.js";

export const CONTACT_FIELDS = [
  "email", "externalId", "firstName", "lastName", "phone", "city", "country", "companyId", "ownerId", "source",
  "lifecycleStage", "leadScore", "tags", "customFields", "consent", "unsubscribed", "lastActivityAt", "lifetimeValue", "orderCount", "createdAt", "updatedAt",
];

const str = (n) => z.string().trim().max(n);
const customValue = z.union([z.string().max(1000), z.number(), z.boolean(), z.null(), z.array(z.string().max(200)).max(50)]);
// Keys cannot contain "$" or "." so they can never become Mongo operators or paths.
export const customFieldsSchema = z.record(z.string().regex(/^[A-Za-z0-9_ -]{1,64}$/, "Invalid custom field key"), customValue).refine((o) => Object.keys(o).length <= 100, "Too many custom fields");
const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const tag = str(50).min(1);

const base = {
  email: z.string().trim().toLowerCase().email().max(254),
  externalId: str(128).min(1),
  firstName: str(100), lastName: str(100), phone: str(40), city: str(100), country: str(100),
  companyId: oid, ownerId: oid, source: str(60),
  lifecycleStage: z.enum(LIFECYCLE),
  leadScore: z.number().min(0).max(100),
  tags: z.array(tag).max(50),
  customFields: customFieldsSchema,
  consent: z.object({ marketing: z.boolean() }).strict(),
  unsubscribed: z.boolean(),
};

/** Upsert: needs email or externalId. Unknown keys are rejected (strict). */
export const upsertContactSchema = z.object({ ...Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v.optional()])) })
  .strict()
  .refine((v) => v.email || v.externalId, { message: "Provide email or externalId", path: ["email"] });

export const createContactSchema = upsertContactSchema;
export const patchContactSchema = z.object(Object.fromEntries(Object.entries(base).map(([k, v]) => [k, k === "email" || k === "externalId" ? v.nullable().optional() : v.optional()]))).strict();

export const identifierSchema = z.object({ email: base.email.optional(), externalId: base.externalId.optional() })
  .strict().refine((v) => v.email || v.externalId, { message: "Provide email or externalId" });

const csvFields = z.string().transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean))
  .refine((a) => a.every((f) => CONTACT_FIELDS.includes(f) || f === "id"), "Unknown field in fields");

export const listContactsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().max(200).optional(),
  fields: csvFields.optional(),
  q: z.string().trim().max(100).optional(),
  email: base.email.optional(),
  externalId: z.string().max(128).optional(),
  lifecycleStage: base.lifecycleStage.optional(),
  tag: tag.optional(),
  source: z.string().max(60).optional(),
  ownerId: oid.optional(),
  createdAfter: z.coerce.date().optional(),
  createdBefore: z.coerce.date().optional(),
  updatedAfter: z.coerce.date().optional(),
}).strict();

export const addTagsSchema = z.object({ contact: identifierSchema, tags: z.array(tag).min(1).max(50) }).strict();
export const mergeSchema = z.object({ primaryId: oid, duplicateId: oid }).strict().refine((v) => v.primaryId !== v.duplicateId, "Cannot merge a contact into itself");
export const noteSchema = z.object({ body: z.string().trim().min(1).max(10000) }).strict();
