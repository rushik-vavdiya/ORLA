import { tenantModel } from "../../utils/model.js";

/** One SMTP configuration per tenant. The password is stored encrypted and never returned. */
export const EmailConfig = tenantModel("EmailConfig", {
  host: String, port: { type: Number, default: 587 }, secure: { type: Boolean, default: false },
  user: String, passEnc: { type: String, select: false },
  fromName: String, fromEmail: String, replyTo: String,
});

export const EmailTemplate = tenantModel(
  "EmailTemplate",
  { name: { type: String, required: true, trim: true, maxlength: 120 }, subject: { type: String, required: true, maxlength: 300 }, bodyHtml: { type: String, required: true, maxlength: 200_000 }, createdBy: { type: "ObjectId" } },
  [{ fields: { name: 1 } }]
);

export const EmailMessage = tenantModel(
  "EmailMessage",
  {
    contactId: { type: "ObjectId", ref: "Contact" },
    direction: { type: String, enum: ["out", "in"], default: "out" },
    kind: { type: String, enum: ["one_to_one", "campaign", "automation", "inbound"], default: "one_to_one" },
    subject: String, bodyHtml: String, bodyText: String,
    from: String, to: String,
    messageId: String, inReplyTo: String, threadId: { type: "ObjectId" },
    campaignId: { type: "ObjectId" }, templateId: { type: "ObjectId" },
    status: { type: String, enum: ["queued", "sent", "failed", "received"], default: "queued" },
    error: String, sentAt: Date, trackingToken: String,
    links: [String],
    openedAt: Date, openCount: { type: Number, default: 0 },
    clickedAt: Date, clickCount: { type: Number, default: 0 },
    unsubscribedAt: Date,
    sentBy: { type: "ObjectId" },
    dedupeKey: String,
  },
  [
    { fields: { dedupeKey: 1 }, options: { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } } },
    { fields: { contactId: 1, createdAt: -1 } },
    { fields: { threadId: 1, createdAt: 1 } },
    { fields: { messageId: 1 } },
    { fields: { campaignId: 1, status: 1 } },
    // a contact receives a campaign once, even if a batch is retried
    { fields: { campaignId: 1, contactId: 1 }, options: { unique: true, partialFilterExpression: { campaignId: { $type: "objectId" }, direction: "out" } } },
  ],
  [{ fields: { trackingToken: 1 }, options: { unique: true, partialFilterExpression: { trackingToken: { $type: "string" } } } }]
);
