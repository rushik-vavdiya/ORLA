import mongoose from "mongoose";
import { tenancyPlugin } from "./tenancyPlugin.js";

/**
 * Defines a tenant-scoped model: timestamps, tenancy plugin.
 * @param {Array<{fields:object, options?:object}>} indexes compound indexes, `tenantId` is prepended
 * @param {Array<{fields:object, options?:object}>} globalIndexes indexes without tenantId (e.g. key prefix lookup)
 */
export function tenantModel(name, definition, indexes = [], globalIndexes = []) {
  const schema = new mongoose.Schema(definition, { timestamps: true, versionKey: false });
  schema.plugin(tenancyPlugin);
  for (const idx of indexes) schema.index({ tenantId: 1, ...idx.fields }, idx.options || {});
  for (const idx of globalIndexes) schema.index(idx.fields, idx.options || {});
  return mongoose.models[name] || mongoose.model(name, schema);
}
