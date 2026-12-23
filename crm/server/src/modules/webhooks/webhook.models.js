import { tenantModel } from "../../utils/model.js";

export const Webhook = tenantModel(
  "Webhook",
  {
    url: { type: String, required: true, maxlength: 2000 },
    description: { type: String, maxlength: 200 },
    events: [String],
    active: { type: Boolean, default: true },
    secretEnc: { type: String, select: false },
    secretLast4: String,
    consecutiveFailures: { type: Number, default: 0 },
    disabledReason: String,
    createdBy: { type: "ObjectId" },
  },
  [{ fields: { active: 1, events: 1 } }]
);

export const WebhookDelivery = tenantModel(
  "WebhookDelivery",
  {
    webhookId: { type: "ObjectId", required: true },
    eventId: { type: String, required: true },
    type: { type: String, required: true },
    payload: { type: Object },
    status: { type: String, enum: ["pending", "success", "failed", "dead"], default: "pending" },
    attempts: { type: Number, default: 0 },
    responseStatus: Number,
    responseBody: String,
    error: String,
    durationMs: Number,
    lastAttemptAt: Date,
    resendOf: { type: "ObjectId" },
    original: { type: Boolean, default: true },
  },
  [
    { fields: { webhookId: 1, createdAt: -1 } },
    { fields: { createdAt: -1 } },
    { fields: { webhookId: 1, eventId: 1 }, options: { unique: true, partialFilterExpression: { original: true } } },
  ]
);
