import { tenantModel } from "../../utils/model.js";

export const AuditLog = tenantModel(
  "AuditLog",
  {
    actor: { type: { id: String, name: String, kind: { type: String, enum: ["user", "api_key", "system"] } }, _id: false },
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    action: { type: String, enum: ["create", "update", "delete", "merge", "login", "key", "export"], required: true },
    before: Object,
    after: Object,
    changes: [{ field: String, from: Object, to: Object, _id: false }],
    requestId: String,
  },
  [{ fields: { entity: 1, entityId: 1, createdAt: -1 } }, { fields: { createdAt: -1 } }, { fields: { "actor.id": 1, createdAt: -1 } }]
);
