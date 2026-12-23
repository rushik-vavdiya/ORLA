import { z } from "zod";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const recurrence = z.object({ freq: z.enum(["daily", "weekly", "monthly"]), interval: z.number().int().min(1).max(365).default(1), until: z.coerce.date().optional() }).strict();

const fields = {
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(10000),
  contactId: oid, companyId: oid, dealId: oid, assigneeId: oid,
  dueAt: z.coerce.date(), remindAt: z.coerce.date(),
  durationMin: z.number().int().min(1).max(1440),
  outcome: z.string().trim().max(200),
  recurrence,
};

export const createActivitySchema = z.object({ type: z.enum(["note", "call", "meeting", "task"]), ...fields, occurredAt: z.coerce.date() })
  .partial({ title: true, body: true, contactId: true, companyId: true, dealId: true, assigneeId: true, dueAt: true, remindAt: true, durationMin: true, outcome: true, recurrence: true, occurredAt: true })
  .strict()
  .superRefine((v, ctx) => {
    if (v.type !== "note" && !v.title) ctx.addIssue({ code: "custom", path: ["title"], message: "Title is required" });
    if (v.type === "note" && !v.body) ctx.addIssue({ code: "custom", path: ["body"], message: "Note text is required" });
    if (v.recurrence && v.type !== "task") ctx.addIssue({ code: "custom", path: ["recurrence"], message: "Only tasks can recur" });
    if (v.recurrence && !v.dueAt) ctx.addIssue({ code: "custom", path: ["dueAt"], message: "A recurring task needs a due date" });
  });

export const patchActivitySchema = z.object({ ...fields, recurrence: recurrence.nullable() }).partial().strict();

export const listActivitiesQuery = z.object({
  type: z.enum(["note", "call", "meeting", "task"]).optional(),
  status: z.enum(["open", "done", "overdue"]).optional(),
  assigneeId: z.union([oid, z.literal("me")]).optional(),
  contactId: oid.optional(), dealId: oid.optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
}).strict();

export const dayQuery = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() }).strict();
