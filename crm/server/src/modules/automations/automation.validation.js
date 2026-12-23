import { z } from "zod";
import { filterSchema } from "../segments/segment.validation.js";
import { TRIGGERS } from "./triggers.js";
import { customFieldsSchema } from "../contacts/contact.validation.js";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);

const trigger = z.discriminatedUnion("type", [
  z.object({ type: z.literal("contact_created"), config: z.object({}).strict().default({}) }),
  z.object({ type: z.literal("tag_added"), config: z.object({ tag: z.string().max(50).optional() }).strict().default({}) }),
  z.object({ type: z.literal("order_placed"), config: z.object({ minTotal: z.number().min(0).optional() }).strict().default({}) }),
  z.object({ type: z.literal("order_status"), config: z.object({ status: z.enum(["paid", "shipped", "delivered", "cancelled", "refunded"]).optional() }).strict().default({}) }),
  z.object({ type: z.literal("ticket_created"), config: z.object({}).strict().default({}) }),
  z.object({ type: z.literal("cart_abandoned"), config: z.object({}).strict().default({}) }),
  z.object({ type: z.literal("deal_stage_changed"), config: z.object({ fromStage: z.string().max(60).optional(), toStage: z.string().max(60).optional() }).strict().default({}) }),
  z.object({ type: z.literal("inbound_event"), config: z.object({ eventType: z.string().regex(/^[a-zA-Z0-9_.:-]{1,64}$/) }).strict() }),
  z.object({ type: z.literal("no_activity"), config: z.object({ days: z.number().int().min(1).max(3650) }).strict() }),
]);

const step = (kind, type, shape) => z.object({ id, kind: z.literal(kind), type: z.literal(type), ...shape }).strict();
const stage = z.enum(["subscriber", "lead", "mql", "sql", "customer", "churned"]);
const FIELD = /^(firstName|lastName|phone|city|country|source|leadScore|customFields\.[A-Za-z0-9_ -]{1,64})$/;

const stepSchema = z.discriminatedUnion("type", [
  step("action", "send_email", { templateId: oid.optional(), subject: z.string().trim().min(1).max(300).optional(), bodyHtml: z.string().min(1).max(200_000).optional(), marketing: z.boolean().default(true) }),
  step("action", "create_task", { title: z.string().trim().min(1).max(200), dueInDays: z.number().int().min(0).max(365).default(1), assignee: z.union([z.literal("owner"), z.literal("none"), oid]).default("owner") }),
  step("action", "change_stage", { stage }),
  step("action", "add_tag", { tag: z.string().trim().min(1).max(50) }),
  step("action", "remove_tag", { tag: z.string().trim().min(1).max(50) }),
  step("action", "update_field", { field: z.string().regex(FIELD, "Field cannot be updated by an automation"), value: z.union([z.string().max(1000), z.number(), z.boolean()]) }),
  step("action", "assign_owner", { owner: z.union([z.literal("round_robin"), oid]) }),
  step("action", "call_webhook", { url: z.string().url().max(2000) }),
  step("action", "notify", { message: z.string().trim().min(1).max(300), to: z.union([z.literal("owner"), oid]).default("owner") }),
  step("delay", "delay", { minutes: z.number().int().min(1).max(60 * 24 * 60) }),
  step("condition", "condition", { rules: filterSchema }),
]).superRefine((s, ctx) => {
  if (s.type === "send_email" && !s.templateId && !(s.subject && s.bodyHtml)) ctx.addIssue({ code: "custom", message: "Pick a template or write a subject and body", path: ["subject"] });
});

export const automationSchema = z.object({
  name: z.string().trim().min(1).max(120), description: z.string().trim().max(400).optional(), active: z.boolean().default(false),
  trigger, conditions: filterSchema.optional(), steps: z.array(stepSchema).min(1).max(30), reentryDays: z.number().int().min(0).max(3650).optional(),
}).strict().superRefine((a, ctx) => { const ids = a.steps.map((s) => s.id); if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "Step ids must be unique", path: ["steps"] }); });
export const patchAutomationSchema = z.object({
  name: z.string().trim().min(1).max(120), description: z.string().trim().max(400), active: z.boolean(), trigger, conditions: filterSchema.nullable(),
  steps: z.array(stepSchema).min(1).max(30), reentryDays: z.number().int().min(0).max(3650),
}).partial().strict();
export const runsQuery = z.object({ status: z.enum(["running", "waiting", "completed", "stopped", "failed"]).optional(), contactId: oid.optional(), limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional() }).strict();
export const manualRunSchema = z.object({ contactId: oid }).strict();
void TRIGGERS; void customFieldsSchema;
