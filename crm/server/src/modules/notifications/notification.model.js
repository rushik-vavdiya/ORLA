import { tenantModel } from "../../utils/model.js";

export const Notification = tenantModel(
  "Notification",
  {
    userId: { type: "ObjectId", required: true },
    kind: { type: String, required: true, maxlength: 40 },
    title: { type: String, required: true, maxlength: 300 },
    // ids the client needs to open the thing: { contactId, dealId, ticketId, activityId }
    refs: { type: Object, default: {} },
    readAt: Date,
  },
  [{ fields: { userId: 1, createdAt: -1 } }, { fields: { userId: 1, readAt: 1 } }],
  [{ fields: { createdAt: 1 }, options: { expireAfterSeconds: 90 * 86400 } }]
);
