import { tenantModel } from "./model.js";

const Counter = tenantModel("Counter", { key: { type: String, required: true }, seq: { type: Number, default: 0 } }, [{ fields: { key: 1 }, options: { unique: true } }]);

/** Next number of a per-tenant sequence (ticket numbers). Atomic. */
export async function nextSeq(key) {
  const c = await Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();
  return c.seq;
}
