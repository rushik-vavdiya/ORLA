import { tenantModel } from "../../utils/model.js";

export const LIFECYCLE = ["subscriber", "lead", "mql", "sql", "customer", "churned"];

export const Contact = tenantModel(
  "Contact",
  {
    email: { type: String, lowercase: true, trim: true },
    externalId: { type: String, trim: true },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    phone: String,
    city: String,
    country: String,
    companyId: { type: "ObjectId", ref: "Company" },
    ownerId: { type: "ObjectId", ref: "User" },
    source: { type: String, default: "manual" },
    lifecycleStage: { type: String, enum: LIFECYCLE, default: "lead" },
    leadScore: { type: Number, default: 0, min: 0, max: 100 },
    tags: [String],
    customFields: { type: Object, default: {} },
    consent: { marketing: { type: Boolean, default: false }, at: Date, ip: String },
    unsubscribed: { type: Boolean, default: false },
    lastActivityAt: Date,
    lifetimeValue: { type: Number, default: 0 },
    orderCount: { type: Number, default: 0 },
    firstOrderAt: Date,
    lastOrderAt: Date,
    rfmR: Number, rfmF: Number, rfmM: Number,
    rfmSegment: String,
    mergedInto: { type: "ObjectId", ref: "Contact", default: null },
  },
  [
    { fields: { email: 1 }, options: { unique: true, partialFilterExpression: { email: { $type: "string" } } } },
    { fields: { externalId: 1 }, options: { unique: true, partialFilterExpression: { externalId: { $type: "string" } } } },
    { fields: { lifecycleStage: 1, createdAt: -1 } },
    { fields: { ownerId: 1, createdAt: -1 } },
    { fields: { tags: 1 } },
    { fields: { lastActivityAt: -1 } },
    { fields: { rfmSegment: 1 } },
    { fields: { source: 1, createdAt: -1 } },
    { fields: { firstName: "text", lastName: "text", email: "text", city: "text" }, options: { name: "contact_text" } },
  ]
);
