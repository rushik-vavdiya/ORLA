import { z } from "zod";
import { upsertContactSchema } from "../contacts/contact.validation.js";
import { STATUSES, PRIORITIES } from "./ticket.models.js";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const tag = z.string().trim().min(1).max(50);

export const createTicketSchema = z.object({
  subject: z.string().trim().min(1).max(300), description: z.string().trim().max(20000).optional(),
  priority: z.enum(PRIORITIES).default("normal"), tags: z.array(tag).max(20).default([]),
  contact: upsertContactSchema.optional(), contactId: oid.optional(), assigneeId: oid.optional(),
  channel: z.string().trim().max(40).optional(), externalId: z.string().trim().max(128).optional(),
}).strict();
export const publicTicketSchema = createTicketSchema.omit({ contactId: true, assigneeId: true }).extend({ contact: upsertContactSchema }).strict();

export const patchTicketSchema = z.object({
  subject: z.string().trim().min(1).max(300), status: z.enum(STATUSES), priority: z.enum(PRIORITIES), assigneeId: oid.nullable(), tags: z.array(tag).max(20),
}).partial().strict();

export const replySchema = z.object({ body: z.string().trim().min(1).max(20000), internal: z.boolean().default(false), cannedId: oid.optional(), status: z.enum(STATUSES).optional() }).strict();

export const ticketsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional(),
  status: z.enum(STATUSES).optional(), priority: z.enum(PRIORITIES).optional(), assigneeId: z.union([oid, z.literal("me"), z.literal("unassigned")]).optional(),
  contactId: oid.optional(), q: z.string().trim().max(100).optional(), breached: z.enum(["true"]).optional(),
}).strict();

export const cannedSchema = z.object({ title: z.string().trim().min(1).max(120), shortcut: z.string().trim().max(30).optional(), body: z.string().trim().min(1).max(10000) }).strict();
export const patchCannedSchema = cannedSchema.partial().strict();
