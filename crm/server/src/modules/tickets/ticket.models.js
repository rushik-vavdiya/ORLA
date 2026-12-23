import { tenantModel } from "../../utils/model.js";

export const STATUSES = ["open", "pending", "on_hold", "solved", "closed"];
export const PRIORITIES = ["low", "normal", "high", "urgent"];

export const Ticket = tenantModel(
  "Ticket",
  {
    number: { type: Number, required: true },
    subject: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, maxlength: 20000 },
    status: { type: String, enum: STATUSES, default: "open" },
    priority: { type: String, enum: PRIORITIES, default: "normal" },
    contactId: { type: "ObjectId", ref: "Contact" },
    assigneeId: { type: "ObjectId", ref: "User", default: null },
    channel: { type: String, default: "manual" },
    tags: [String],
    externalId: String,
    idempotencyKey: String,
    firstResponseDueAt: Date, resolutionDueAt: Date,
    firstRespondedAt: Date, resolvedAt: Date,
    // time spent waiting on the customer does not count against the resolution SLA
    pausedAt: Date,
    breached: { firstResponse: { type: Boolean, default: false }, resolution: { type: Boolean, default: false } },
    lastMessageAt: Date,
    createdBy: { type: "ObjectId" },
  },
  [
    { fields: { number: 1 }, options: { unique: true } },
    { fields: { status: 1, priority: 1, createdAt: -1 } },
    { fields: { assigneeId: 1, status: 1 } },
    { fields: { contactId: 1, createdAt: -1 } },
    { fields: { status: 1, firstResponseDueAt: 1 } },
    { fields: { status: 1, resolutionDueAt: 1 } },
    { fields: { externalId: 1 }, options: { sparse: true } },
    { fields: { idempotencyKey: 1 }, options: { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } } },
  ]
);

export const TicketMessage = tenantModel(
  "TicketMessage",
  {
    ticketId: { type: "ObjectId", required: true },
    kind: { type: String, enum: ["customer", "agent", "internal"], required: true },
    authorId: { type: "ObjectId" },
    authorName: String,
    body: { type: String, required: true, maxlength: 20000 },
    emailed: Boolean, emailError: String,
  },
  [{ fields: { ticketId: 1, createdAt: 1 } }]
);

export const CannedReply = tenantModel(
  "CannedReply",
  { title: { type: String, required: true, trim: true, maxlength: 120 }, shortcut: { type: String, trim: true, maxlength: 30 }, body: { type: String, required: true, maxlength: 10000 } },
  [{ fields: { title: 1 } }]
);
