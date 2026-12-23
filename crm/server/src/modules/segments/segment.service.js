import mongoose from "mongoose";
import { Segment, SegmentMember } from "./segment.model.js";
import { Contact } from "../contacts/contact.model.js";
import { compileFilter } from "./segment.query.js";
import { recordAudit } from "../audit/audit.service.js";
import { paginate } from "../../utils/pagination.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

const live = { mergedInto: null };

/** Live count and a sample for the builder. Validates the filter by compiling it. */
export async function preview(filter, scope = {}) {
  const q = { ...live, ...scope, ...compileFilter(filter) };
  const [count, sample] = await Promise.all([Contact.countDocuments(q), Contact.find(q).sort({ _id: -1 }).limit(5).select("firstName lastName email").lean()]);
  return { count, sample: sample.map((c) => ({ id: String(c._id), firstName: c.firstName, lastName: c.lastName, email: c.email })) };
}

export async function getSegment(id) {
  const s = await Segment.findById(id).lean();
  if (!s) throw new NotFoundError("Segment not found");
  return s;
}

/** Mongo filter selecting the segment's contacts (before consent/unsubscribe rules). */
export async function audienceFilter(segment) {
  if (segment.kind === "dynamic") return { ...live, ...compileFilter(segment.filter) };
  const ids = (await SegmentMember.find({ segmentId: segment._id }).select("contactId").limit(200_000).lean()).map((m) => m.contactId);
  return { ...live, _id: { $in: ids } };
}

export async function countSegment(segment) {
  const n = await Contact.countDocuments(await audienceFilter(segment));
  await Segment.updateOne({ _id: segment._id }, { $set: { cachedCount: n, countedAt: new Date() } });
  return n;
}

export async function createSegment(input, ctx) {
  if (input.kind === "dynamic") compileFilter(input.filter);
  const s = await Segment.create({ ...input, createdBy: ctx.actor.kind === "user" ? ctx.actor.id : undefined });
  await countSegment(s);
  await recordAudit({ actor: ctx.actor, entity: "segments", entityId: s._id, action: "create", after: s, requestId: ctx.requestId });
  return Segment.findById(s._id).lean();
}

export async function updateSegment(id, patch, ctx) {
  const before = await getSegment(id);
  if (patch.filter) { if (before.kind === "static") throw new BadRequestError("Static lists have no filter"); compileFilter(patch.filter); }
  const after = await Segment.findOneAndUpdate({ _id: id }, { $set: patch }, { returnDocument: "after" }).lean();
  await countSegment(after);
  await recordAudit({ actor: ctx.actor, entity: "segments", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  return Segment.findById(id).lean();
}

export async function deleteSegment(id, ctx) {
  const before = await getSegment(id);
  await Segment.deleteOne({ _id: id });
  await SegmentMember.deleteMany({ segmentId: id });
  await recordAudit({ actor: ctx.actor, entity: "segments", entityId: id, action: "delete", before, requestId: ctx.requestId });
}

/** Static lists: add contacts (existing ones in this tenant only), idempotent. */
export async function addMembers(id, contactIds) {
  const seg = await getSegment(id);
  if (seg.kind !== "static") throw new BadRequestError("Only static lists have members");
  const valid = await Contact.find({ _id: { $in: contactIds }, ...live }).select("_id").lean();
  if (valid.length) await SegmentMember.bulkWrite(valid.map((c) => ({ updateOne: { filter: { segmentId: seg._id, contactId: c._id, tenantId: seg.tenantId }, update: { $setOnInsert: { segmentId: seg._id, contactId: c._id, tenantId: seg.tenantId } }, upsert: true } })));
  return { added: valid.length, count: await countSegment(seg) };
}
export async function removeMembers(id, contactIds) {
  const seg = await getSegment(id);
  await SegmentMember.deleteMany({ segmentId: id, contactId: { $in: contactIds } });
  return { count: await countSegment(seg) };
}

export async function members(id, { limit, cursor }) {
  const seg = await getSegment(id);
  if (seg.kind === "static") {
    const { items, nextCursor } = await paginate(SegmentMember, { filter: { segmentId: id }, limit, cursor });
    const contacts = await Contact.find({ _id: { $in: items.map((m) => m.contactId) } }).select("firstName lastName email lifecycleStage").lean();
    return { items: contacts, nextCursor };
  }
  const filter = await audienceFilter(seg);
  return paginate(Contact, { filter, limit, cursor, select: { firstName: 1, lastName: 1, email: 1, lifecycleStage: 1 } });
}

export const listSegments = () => Segment.find().sort({ name: 1 }).lean();
export const oidOf = (v) => new mongoose.Types.ObjectId(String(v));
