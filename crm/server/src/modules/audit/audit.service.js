import { AuditLog } from "./auditLog.model.js";

const SENSITIVE = new Set(["passwordHash", "keyHash", "secret"]);
const plain = (d) => (d?.toObject ? d.toObject() : d);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Field-level diff between two plain objects (top-level keys).
 * @returns {{field:string, from:any, to:any}[]}
 */
export function diff(before = {}, after = {}) {
  const out = [];
  for (const key of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) {
    if (["updatedAt", "createdAt", "_id"].includes(key) || SENSITIVE.has(key)) continue;
    if (!same(before?.[key], after?.[key])) out.push({ field: key, from: before?.[key] ?? null, to: after?.[key] ?? null });
  }
  return out;
}

const strip = (o) => (o ? Object.fromEntries(Object.entries(o).filter(([k]) => !SENSITIVE.has(k))) : o);

/**
 * Records who changed what, with before and after. Update entries with no change are skipped.
 * @param {{actor:object, entity:string, entityId:any, action:string, before?:object, after?:object, requestId?:string}} e
 */
export async function recordAudit({ actor, entity, entityId, action, before, after, requestId }) {
  const b = strip(plain(before));
  const a = strip(plain(after));
  const changes = action === "update" ? diff(b, a) : [];
  if (action === "update" && !changes.length) return null;
  return AuditLog.create({ actor, entity, entityId: String(entityId), action, before: b, after: a, changes, requestId });
}
