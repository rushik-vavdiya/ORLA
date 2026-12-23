import { Contact } from "./contact.model.js";
import { Activity } from "../activities/activity.model.js";
import { recordAudit } from "../audit/audit.service.js";
import { emit } from "../../utils/bus.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { ConflictError, NotFoundError } from "../../utils/errors.js";

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const tenant = () => currentTenantId();

/** Finds a contact by externalId first, then email. @param {{email?:string, externalId?:string}} ref */
export async function findByIdentifier(ref) {
  if (ref.externalId) {
    const byExt = await Contact.findOne({ externalId: ref.externalId, mergedInto: null });
    if (byExt) return byExt;
  }
  if (ref.email) return Contact.findOne({ email: ref.email.toLowerCase(), mergedInto: null });
  return null;
}

/**
 * Idempotent create-or-update. Same input twice yields one contact; tags merge, custom fields merge.
 * @param {object} input validated by upsertContactSchema
 * @param {{actor:object, requestId?:string, source?:string, ip?:string}} ctx
 * @returns {Promise<{contact:object, created:boolean}>}
 */
export async function upsertContact(input, ctx, retry = true) {
  const { customFields, tags, consent, ...fields } = input;
  const existing = await findByIdentifier(input);
  const set = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  if (consent) set.consent = { marketing: consent.marketing, at: new Date(), ip: ctx.ip };

  if (existing) {
    // An email owned by another contact would break uniqueness: report it clearly.
    if (set.email && set.email !== existing.email && (await Contact.exists({ email: set.email, _id: { $ne: existing._id } })))
      throw new ConflictError("Another contact already uses this email");
    const before = existing.toObject();
    for (const [k, v] of Object.entries(customFields || {})) set[`customFields.${k}`] = v;
    const update = { ...(Object.keys(set).length && { $set: set }), ...(tags?.length && { $addToSet: { tags: { $each: tags } } }) };
    const after = Object.keys(update).length ? await Contact.findOneAndUpdate({ _id: existing._id }, update, { returnDocument: "after", runValidators: true }) : existing;
    await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: existing._id, action: "update", before, after, requestId: ctx.requestId });
    emit("contact.updated", tenant(), { contactId: String(existing._id) });
    return { contact: after, created: false };
  }

  try {
    const doc = await Contact.create({ ...set, tags: tags ?? [], customFields: customFields ?? {}, source: set.source ?? ctx.source ?? "api", lastActivityAt: new Date() });
    await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: doc._id, action: "create", after: doc, requestId: ctx.requestId });
    if (ctx.source !== "ui") await Activity.create({ type: "event", contactId: doc._id, title: "Contact created", data: { type: "contact.created", source: doc.source }, source: "api" });
    emit("contact.created", tenant(), { contactId: String(doc._id), source: doc.source });
    return { contact: doc, created: true };
  } catch (e) {
    // Two concurrent upserts of the same person: the loser becomes an update.
    if (e.code === 11000 && retry) return upsertContact(input, ctx, false);
    throw e;
  }
}

/** Builds the validated Mongo filter for list queries. Only whitelisted keys are ever used. */
export function buildContactFilter(q, scope = {}) {
  const f = { mergedInto: null, ...scope };
  if (q.email) f.email = q.email;
  if (q.externalId) f.externalId = q.externalId;
  if (q.lifecycleStage) f.lifecycleStage = q.lifecycleStage;
  if (q.tag) f.tags = q.tag;
  if (q.source) f.source = q.source;
  if (q.ownerId && !scope.ownerId) f.ownerId = q.ownerId;
  if (q.createdAfter || q.createdBefore) f.createdAt = { ...(q.createdAfter && { $gte: q.createdAfter }), ...(q.createdBefore && { $lte: q.createdBefore }) };
  if (q.updatedAfter) f.updatedAt = { $gte: q.updatedAfter };
  if (q.q) f.$or = q.q.includes("@") ? [{ email: { $regex: `^${escapeRe(q.q.toLowerCase())}` } }] : [{ $text: { $search: q.q } }];
  return f;
}

/** Cursor-paginated list. @param {object} scope record-level filter from RBAC */
export async function listContacts(q, scope) {
  const filter = buildContactFilter(q, scope);
  // $text cannot live inside $or with other clauses, so lift it.
  if (filter.$or?.[0]?.$text) { filter.$text = filter.$or[0].$text; delete filter.$or; }
  const select = q.fields?.length ? Object.fromEntries(q.fields.filter((x) => x !== "id").map((x) => [x, 1])) : undefined;
  return paginate(Contact, { filter, limit: q.limit, cursor: q.cursor, select });
}

export async function getContact(id, scope = {}) {
  const c = await Contact.findOne({ _id: id, mergedInto: null, ...scope }).lean();
  if (!c) throw new NotFoundError("Contact not found");
  return c;
}

export async function updateContact(id, patch, ctx, scope = {}) {
  const before = await getContact(id, scope);
  const { customFields, consent, ...rest } = patch;
  const set = { ...rest };
  const unset = {};
  for (const k of ["email", "externalId"]) if (set[k] === null) { delete set[k]; unset[k] = ""; }
  for (const [k, v] of Object.entries(customFields || {})) set[`customFields.${k}`] = v;
  if (consent) set.consent = { marketing: consent.marketing, at: new Date(), ip: ctx.ip };
  const after = await Contact.findOneAndUpdate({ _id: id }, { ...(Object.keys(set).length && { $set: set }), ...(Object.keys(unset).length && { $unset: unset }) }, { returnDocument: "after", runValidators: true }).catch((e) => {
    if (e.code === 11000) throw new ConflictError("Another contact already uses this email or externalId");
    throw e;
  });
  await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  emit("contact.updated", tenant(), { contactId: String(id) });
  return after.toObject();
}

export async function deleteContact(id, ctx, scope = {}) {
  const before = await getContact(id, scope);
  await Contact.deleteOne({ _id: id });
  await Activity.deleteMany({ contactId: id });
  await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: id, action: "delete", before, requestId: ctx.requestId });
  emit("contact.deleted", tenant(), { contactId: String(id) });
}

/** Adds tags to an existing contact and emits tag.added for automations. @returns the contact */
export async function addTags(ref, tags, ctx) {
  const c = await findByIdentifier(ref);
  if (!c) throw new NotFoundError("Contact not found");
  const fresh = tags.filter((t) => !c.tags.includes(t));
  if (!fresh.length) return c;
  const after = await Contact.findOneAndUpdate({ _id: c._id }, { $addToSet: { tags: { $each: fresh } } }, { returnDocument: "after" });
  await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: c._id, action: "update", before: c, after, requestId: ctx.requestId });
  for (const tag of fresh) emit("contact.tag_added", tenant(), { contactId: String(c._id), tag });
  return after;
}

/**
 * Merges duplicate into primary: fills empty fields, unions tags, moves timeline and deals,
 * sums order stats, then retires the duplicate (kept, flagged, identifiers released).
 * Steps are ordered and safe to re-run if interrupted.
 */
export async function mergeContacts(primaryId, duplicateId, ctx) {
  const [primary, dup] = await Promise.all([getContact(primaryId), getContact(duplicateId)]);
  const fill = {};
  for (const f of ["email", "externalId", "firstName", "lastName", "phone", "city", "country", "companyId", "ownerId"]) if (!primary[f] && dup[f]) fill[f] = dup[f];
  // Release the duplicate's identifiers first so the primary can take them over.
  await Contact.updateOne({ _id: duplicateId }, { $unset: { email: "", externalId: "" }, $set: { mergedInto: primaryId } });
  const customFields = { ...dup.customFields, ...primary.customFields };
  const after = await Contact.findOneAndUpdate({ _id: primaryId }, {
    $set: { ...fill, customFields, lifetimeValue: (primary.lifetimeValue || 0) + (dup.lifetimeValue || 0), orderCount: (primary.orderCount || 0) + (dup.orderCount || 0), leadScore: Math.max(primary.leadScore, dup.leadScore), lastActivityAt: [primary.lastActivityAt, dup.lastActivityAt].filter(Boolean).sort((a, b) => b - a)[0] },
    $addToSet: { tags: { $each: dup.tags || [] } },
  }, { returnDocument: "after" });
  await Activity.updateMany({ contactId: duplicateId }, { $set: { contactId: primaryId } });
  const { Deal } = await import("../deals/deal.model.js");
  await Deal.updateMany({ contactId: duplicateId }, { $set: { contactId: primaryId } });
  await recordAudit({ actor: ctx.actor, entity: "contacts", entityId: primaryId, action: "merge", before: primary, after: { ...after.toObject(), mergedFrom: String(duplicateId) }, requestId: ctx.requestId });
  emit("contact.merged", tenant(), { primaryId: String(primaryId), duplicateId: String(duplicateId) });
  return after.toObject();
}

/** Unified timeline for a contact, newest first. */
export const timeline = (contactId, { limit = 30, cursor } = {}) =>
  paginate(Activity, { filter: { contactId }, limit, cursor, sortField: "occurredAt" });

export async function addNote(contactId, body, ctx) {
  await getContact(contactId);
  const { createActivity } = await import("../activities/activity.service.js");
  return createActivity({ type: "note", body, contactId }, ctx);
}
