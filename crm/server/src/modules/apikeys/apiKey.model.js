import { tenantModel } from "../../utils/model.js";
import { PUBLISHABLE_SCOPES, SCOPES } from "./scopes.js";

void SCOPES; void PUBLISHABLE_SCOPES;

export const ApiKey = tenantModel(
  "ApiKey",
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    kind: { type: String, enum: ["secret", "publishable"], default: "secret" },
    environment: { type: String, enum: ["live", "test"], default: "live" },
    prefix: { type: String, required: true },
    keyHash: { type: String, required: true, select: false },
    last4: { type: String, required: true },
    scopes: [String],
    ipAllowlist: [String],
    allowedOrigins: [String],
    expiresAt: Date,
    revokedAt: Date,
    rotatedToId: { type: "ObjectId", default: null },
    rateLimitPerMin: { type: Number, default: 600, min: 1, max: 100000 },
    createdBy: { type: "ObjectId", ref: "User" },
    lastUsedAt: Date,
    lastUsedIp: String,
    usageCount: { type: Number, default: 0 },
  },
  [{ fields: { createdAt: -1 } }],
  // The prefix is looked up before the tenant is known, so it is unique globally.
  [{ fields: { prefix: 1 }, options: { unique: true } }]
);

/** Rolling log of public API requests (30 days) for the Developers page and usage stats. */
export const ApiRequestLog = tenantModel(
  "ApiRequestLog",
  {
    keyId: { type: "ObjectId", index: true },
    keyPrefix: String,
    method: String,
    path: String,
    status: Number,
    ip: String,
    requestId: String,
    durationMs: Number,
    at: { type: Date, default: Date.now },
  },
  [{ fields: { at: -1 } }, { fields: { keyId: 1, at: -1 } }],
  [{ fields: { at: 1 }, options: { expireAfterSeconds: 60 * 60 * 24 * 30 } }]
);
