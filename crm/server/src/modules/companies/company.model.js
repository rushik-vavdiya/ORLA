import { tenantModel } from "../../utils/model.js";

export const Company = tenantModel(
  "Company",
  {
    name: { type: String, required: true, trim: true },
    domain: { type: String, lowercase: true, trim: true },
    industry: String,
    size: String,
    ownerId: { type: "ObjectId", ref: "User" },
    tags: [String],
    customFields: { type: Object, default: {} },
    externalId: String,
  },
  [{ fields: { name: 1 } }, { fields: { domain: 1 } }, { fields: { externalId: 1 }, options: { sparse: true } }]
);
