import { tenantModel } from "../../utils/model.js";

/** A saved list configuration: filters, columns and sort for one resource. Private, or shared with the workspace. */
export const SavedView = tenantModel(
  "SavedView",
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    resource: { type: String, enum: ["contacts", "deals", "tickets", "companies"], required: true },
    userId: { type: "ObjectId", required: true },
    shared: { type: Boolean, default: false },
    // plain query parameters for the list API (never executed server-side, only echoed back)
    query: { type: Object, default: {} },
    columns: [String],
    sort: String,
  },
  [{ fields: { resource: 1, userId: 1 } }, { fields: { resource: 1, shared: 1 } }]
);

/** Defines a custom contact field so forms, imports and filters know its label and type. */
export const CustomFieldDef = tenantModel(
  "CustomFieldDef",
  {
    entity: { type: String, enum: ["contact", "company", "deal"], default: "contact" },
    key: { type: String, required: true, match: /^[A-Za-z0-9_ -]{1,64}$/ },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ["text", "number", "date", "boolean", "select", "multiselect"], default: "text" },
    options: [String],
  },
  [{ fields: { entity: 1, key: 1 }, options: { unique: true } }]
);
