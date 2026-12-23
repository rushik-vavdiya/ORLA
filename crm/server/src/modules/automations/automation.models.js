import { tenantModel } from "../../utils/model.js";

export const Automation = tenantModel(
  "Automation",
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, maxlength: 400 },
    active: { type: Boolean, default: false },
    // { type, config }: Mixed, because a nested field called "type" confuses Mongoose
    trigger: { type: Object, required: true },
    // Contact filter (same language as segments) that must match when the run starts
    conditions: { type: Object },
    steps: [{ type: Object }],
    reentryDays: { type: Number, default: 0, min: 0, max: 3650 },
    rrCursor: { type: Number, default: 0 },
    preset: String,
    createdBy: { type: "ObjectId" },
  },
  [{ fields: { active: 1, "trigger.type": 1 } }]
);

export const AutomationRun = tenantModel(
  "AutomationRun",
  {
    automationId: { type: "ObjectId", required: true },
    automationName: String,
    contactId: { type: "ObjectId", required: true },
    status: { type: String, enum: ["running", "waiting", "completed", "stopped", "failed"], default: "running" },
    cursor: { type: Number, default: 0 },
    trigger: { type: Object },
    log: [{ type: Object }],
    reason: String,
    dedupeKey: String,
    startedAt: { type: Date, default: Date.now },
    finishedAt: Date,
  },
  [
    { fields: { automationId: 1, startedAt: -1 } },
    { fields: { automationId: 1, contactId: 1, startedAt: -1 } },
    { fields: { contactId: 1, startedAt: -1 } },
    { fields: { dedupeKey: 1 }, options: { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } } },
  ]
);
