import { tenantModel } from "../../utils/model.js";

export const Campaign = tenantModel(
  "Campaign",
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true, maxlength: 300 },
    bodyHtml: { type: String, required: true, maxlength: 200_000 },
    templateId: { type: "ObjectId" },
    segmentId: { type: "ObjectId", required: true },
    status: { type: String, enum: ["draft", "scheduled", "sending", "paused", "sent"], default: "draft" },
    requireConsent: { type: Boolean, default: true },
    scheduledAt: Date, startedAt: Date, finishedAt: Date,
    cursorId: { type: "ObjectId" },
    recipientCount: { type: Number, default: 0 },
    createdBy: { type: "ObjectId" },
  },
  [{ fields: { status: 1, createdAt: -1 } }]
);
