import { tenantModel } from "../../utils/model.js";

export const Deal = tenantModel(
  "Deal",
  {
    title: { type: String, required: true, trim: true },
    pipelineId: { type: "ObjectId", ref: "Pipeline", required: true },
    stageId: { type: "ObjectId", required: true },
    value: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR" },
    contactId: { type: "ObjectId", ref: "Contact" },
    companyId: { type: "ObjectId", ref: "Company" },
    ownerId: { type: "ObjectId", ref: "User" },
    expectedCloseDate: Date,
    status: { type: String, enum: ["open", "won", "lost"], default: "open" },
    lostReason: String,
    closedAt: Date,
    position: { type: Number, default: () => Date.now() },
    source: { type: String, default: "manual" },
    stageEnteredAt: { type: Date, default: Date.now },
    stageHistory: [{ _id: false, stageId: "ObjectId", enteredAt: Date, leftAt: { type: Date, default: null } }],
    rotAlertedFor: Date,
    idempotencyKey: String,
  },
  [
    { fields: { pipelineId: 1, stageId: 1, position: 1 } },
    { fields: { pipelineId: 1, status: 1, stageEnteredAt: 1 } },
    { fields: { ownerId: 1, status: 1 } },
    { fields: { contactId: 1 } },
    { fields: { status: 1, expectedCloseDate: 1 } },
    { fields: { idempotencyKey: 1 }, options: { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } } },
  ]
);
