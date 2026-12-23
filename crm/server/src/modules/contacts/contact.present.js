/** API shape: `id` instead of `_id`, no tenant or internal fields. Works on lean docs or documents. */
export function presentContact(c, fields) {
  const o = c?.toObject ? c.toObject() : { ...c };
  const { _id, tenantId, mergedInto, ...rest } = o; // eslint-disable-line no-unused-vars
  const out = { id: String(_id), ...rest };
  for (const k of ["companyId", "ownerId"]) if (out[k]) out[k] = String(out[k]);
  if (!fields?.length) return out;
  return Object.fromEntries(Object.entries(out).filter(([k]) => k === "id" || fields.includes(k)));
}
