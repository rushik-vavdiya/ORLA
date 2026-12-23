import mongoose from "mongoose";

/**
 * Persistent job. `runAt` survives restarts, so delayed work (automation waits, scheduled campaigns)
 * is never lost. Not tenant-plugin scoped on purpose: the worker serves every tenant and binds
 * the tenant context itself when it runs a handler.
 */
const schema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    type: { type: String, required: true },
    payload: { type: Object, default: {} },
    runAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ["queued", "running", "done", "dead"], default: "queued" },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    lockedUntil: Date,
    lastError: String,
    // Unique per tenant: enqueueing the same logical job twice is a no-op.
    dedupeKey: String,
    finishedAt: Date,
  },
  { timestamps: true, versionKey: false }
);
schema.index({ status: 1, runAt: 1 });
schema.index({ status: 1, lockedUntil: 1 });
schema.index({ tenantId: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } });
// done jobs are kept for 7 days, then removed
schema.index({ finishedAt: 1 }, { expireAfterSeconds: 7 * 86400, partialFilterExpression: { status: "done" } });

export const Job = mongoose.models.Job || mongoose.model("Job", schema);
