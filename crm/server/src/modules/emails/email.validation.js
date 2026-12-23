import { z } from "zod";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const host = z.string().trim().min(1).max(253).regex(/^[A-Za-z0-9.-]+$/, "Invalid host");

export const emailConfigSchema = z.object({
  host: host.optional(), port: z.number().int().min(1).max(65535).optional(), secure: z.boolean().optional(),
  user: z.string().max(200).optional(), pass: z.string().max(500).optional(),
  fromName: z.string().trim().max(100).optional(), fromEmail: z.string().email().max(254).optional(), replyTo: z.string().email().max(254).optional(),
}).strict();

export const templateSchema = z.object({ name: z.string().trim().min(1).max(120), subject: z.string().trim().min(1).max(300), bodyHtml: z.string().min(1).max(200_000) }).strict();
export const patchTemplateSchema = templateSchema.partial().strict();

export const sendEmailSchema = z.object({
  contactId: oid, templateId: oid.optional(), subject: z.string().trim().min(1).max(300), bodyHtml: z.string().min(1).max(200_000),
  threadId: oid.optional(), inReplyTo: z.string().max(300).optional(),
}).strict();

export const testSendSchema = z.object({ to: z.string().email() }).strict();
export const threadsQuery = z.object({ contactId: oid.optional(), limit: z.coerce.number().int().min(1).max(100).default(30), before: z.coerce.date().optional() }).strict();

export const inboundSchema = z.object({
  from: z.string().email().max(254), subject: z.string().max(300).optional(), text: z.string().max(200_000).optional(), html: z.string().max(500_000).optional(),
  messageId: z.string().max(300).optional(), inReplyTo: z.string().max(300).optional(),
}).strict();
