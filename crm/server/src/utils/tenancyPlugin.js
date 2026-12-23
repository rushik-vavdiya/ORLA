import mongoose from "mongoose";
import { currentTenantId } from "./tenantContext.js";

const QUERY_OPS = [
  "find", "findOne", "countDocuments", "distinct",
  "findOneAndUpdate", "findOneAndDelete", "findOneAndReplace",
  "updateOne", "updateMany", "replaceOne", "deleteOne", "deleteMany",
];

function resolveTenant(opts) {
  const id = opts?.tenantId ?? currentTenantId();
  if (!id) throw new Error("Tenant context missing: refusing to run an unscoped query");
  return new mongoose.Types.ObjectId(String(id));
}

/**
 * Makes cross-tenant access impossible. Adds `tenantId`, then forces it into every
 * query, aggregate, insert and save. A query without tenant context throws.
 * Opt out explicitly with `.setOptions({ skipTenant: true })` (system jobs only).
 */
export function tenancyPlugin(schema) {
  schema.add({ tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true } });

  for (const op of QUERY_OPS) {
    schema.pre(op, function () {
      const opts = this.getOptions();
      if (opts.skipTenant) return;
      const tenantId = resolveTenant(opts);
      this.where({ tenantId });
      const update = this.getUpdate?.();
      if (update) {
        for (const key of ["$set", "$setOnInsert"]) if (update[key]) delete update[key].tenantId;
        delete update.tenantId;
      }
    });
  }

  schema.pre("aggregate", function () {
    if (this.options?.skipTenant) return;
    this.pipeline().unshift({ $match: { tenantId: resolveTenant(this.options) } });
  });

  schema.pre("validate", function () {
    if (!this.tenantId) {
      const id = currentTenantId();
      if (id) this.tenantId = id;
    }
  });

  schema.pre("insertMany", function (docs) {
    const tenantId = resolveTenant();
    for (const d of Array.isArray(docs) ? docs : [docs]) d.tenantId = d.tenantId ?? tenantId;
  });
}
