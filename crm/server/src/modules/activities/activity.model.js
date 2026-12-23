import { tenantModel } from "../../utils/model.js";

export const ACTIVITY_TYPES = ["note", "call", "meeting", "task", "email", "order", "page", "ticket", "event"];

/** One collection for the unified timeline and for tasks (type "task"). */
export const Activity = tenantModel(
  "Activity",
  {
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    contactId: { type: "ObjectId", ref: "Contact" },
    companyId: { type: "ObjectId", ref: "Company" },
    dealId: { type: "ObjectId", ref: "Deal" },
    actorId: { type: "ObjectId", ref: "User" },
    assigneeId: { type: "ObjectId", ref: "User" },
    title: String,
    body: String,
    data: { type: Object },
    mentions: [{ type: "ObjectId", ref: "User" }],
    dueAt: Date,
    remindAt: Date,
    reminderSentAt: Date,
    doneAt: Date,
    durationMin: Number,
    outcome: String,
    recurrence: { type: { freq: { type: String, enum: ["daily", "weekly", "monthly"] }, interval: { type: Number, min: 1, max: 365, default: 1 }, until: Date }, _id: false },
    nextCreated: { type: Boolean, default: false },
    occurredAt: { type: Date, default: Date.now },
    source: { type: String, default: "ui" },
    idempotencyKey: String,
  },
  [
    { fields: { contactId: 1, occurredAt: -1 } },
    { fields: { dealId: 1, occurredAt: -1 } },
    { fields: { type: 1, assigneeId: 1, doneAt: 1, dueAt: 1 } },
    { fields: { assigneeId: 1, dueAt: 1 } },
    { fields: { remindAt: 1 }, options: { partialFilterExpression: { remindAt: { $type: "date" } } } },
    { fields: { idempotencyKey: 1 }, options: { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } } },
  ]
);
