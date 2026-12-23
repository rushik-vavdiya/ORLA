import { tenantModel } from "../../utils/model.js";

export const Segment = tenantModel(
  "Segment",
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    kind: { type: String, enum: ["dynamic", "static"], default: "dynamic" },
    filter: { type: Object },
    cachedCount: { type: Number, default: 0 },
    countedAt: Date,
    createdBy: { type: "ObjectId", ref: "User" },
  },
  [{ fields: { name: 1 } }]
);

/** Membership of a static list. */
export const SegmentMember = tenantModel(
  "SegmentMember",
  { segmentId: { type: "ObjectId", required: true }, contactId: { type: "ObjectId", required: true } },
  [{ fields: { segmentId: 1, contactId: 1 }, options: { unique: true } }, { fields: { contactId: 1 } }]
);
