import { tenantModel } from "../../utils/model.js";
import { ROLES } from "../rbac/rbac.js";

export const User = tenantModel(
  "User",
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ROLES, default: "agent" },
    teamId: { type: String, default: null },
    active: { type: Boolean, default: true },
    inviteTokenHash: { type: String, select: false },
    inviteExpiresAt: Date,
    invitedBy: { type: "ObjectId" },
  },
  [{ fields: { email: 1 }, options: { unique: true } }],
  [{ fields: { inviteTokenHash: 1 }, options: { sparse: true } }]
);
