import mongoose from "mongoose";
import { Deal } from "./deal.model.js";
import { Pipeline } from "./pipeline.model.js";
import { Contact } from "../contacts/contact.model.js";
import { Activity } from "../activities/activity.model.js";
import { defaultPipeline, findStage, getPipeline } from "./pipeline.service.js";
import { upsertContact } from "../contacts/contact.service.js";
import { recordAudit } from "../audit/audit.service.js";
import { emit } from "../../utils/bus.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

const oid = (v) => new mongoose.Types.ObjectId(String(v));
const DAY = 86_400_000;
const tid = () => currentTenantId();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** API shape. `rotting` is true when an open deal has sat in its stage longer than the pipeline allows. */
export function presentDeal(d, rotDays) {
  const { _id, tenantId, idempotencyKey, ...rest } = d.toObject ? d.toObject() : d; // eslint-disable-line no-unused-vars
  const out = { id: String(_id), ...rest };
  for (const k of ["pipelineId", "stageId", "contactId", "companyId", "ownerId"]) if (out[k]) out[k] = String(out[k]);
  out.rotting = !!rotDays && out.status === "open" && Date.now() - new Date(out.stageEnteredAt).getTime() > rotDays * DAY;
  return out;
}

/**
 * Creates a deal in a pipeline stage (default pipeline and first stage when omitted).
 * Idempotent when ctx.idempotencyKey is set.
 * @param {object} input validated deal input; may carry `contact: {email|externalId}` instead of contactId
 */
export async function createDeal(input, ctx) {
  if (ctx.idempotencyKey) {
    const prior = await Deal.findOne({ idempotencyKey: ctx.idempotencyKey }).lean();
    if (prior) return { deal: prior, replayed: true };
  }
  const pipeline = input.pipelineId ? await getPipeline(input.pipelineId) : await defaultPipeline();
  if (!pipeline) throw new BadRequestError("No pipeline configured");
  const stage = input.stageId ? findStage(pipeline, input.stageId) : pipeline.stages[0];
  if (!stage) throw new BadRequestError("Stage does not belong to this pipeline");

  let { contactId } = input;
  if (input.contact) contactId = (await upsertContact(input.contact, { ...ctx, source: ctx.source ?? "api" })).contact._id;
  else if (contactId && !(await Contact.exists({ _id: contactId }))) throw new BadRequestError("Contact not found");

  const now = new Date();
  const { contact, ...fields } = input; // eslint-disable-line no-unused-vars
  const deal = await Deal.create({
    ...fields, contactId, pipelineId: pipeline._id, stageId: stage._id, status: stage.kind, stageEnteredAt: now,
    closedAt: stage.kind === "open" ? undefined : now, stageHistory: [{ stageId: stage._id, enteredAt: now, leftAt: null }],
    source: ctx.source ?? "manual", idempotencyKey: ctx.idempotencyKey,
  });
  await recordAudit({ actor: ctx.actor, entity: "deals", entityId: deal._id, action: "create", after: deal, requestId: ctx.requestId });
  if (contactId) await Activity.create({ type: "event", contactId, dealId: deal._id, title: `Deal created: ${deal.title}`, data: { type: "deal.created", value: deal.value, stage: stage.name }, source: ctx.source ?? "ui" });
  emit("deal.created", tid(), { dealId: String(deal._id), contactId: contactId && String(contactId), stage: stage.name });
  return { deal: deal.toObject(), replayed: false };
}

export async function getDeal(id, scope = {}) {
  const d = await Deal.findOne({ _id: id, ...scope }).lean();
  if (!d) throw new NotFoundError("Deal not found");
  return d;
}

/** Edits fields (not the stage: use moveDeal). */
export async function updateDeal(id, patch, ctx, scope = {}) {
  const before = await getDeal(id, scope);
  const after = await Deal.findOneAndUpdate({ _id: id }, { $set: patch }, { returnDocument: "after", runValidators: true }).lean();
  await recordAudit({ actor: ctx.actor, entity: "deals", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  emit("deal.updated", tid(), { dealId: String(id) });
  return after;
}

export async function deleteDeal(id, ctx, scope = {}) {
  const before = await getDeal(id, scope);
  await Deal.deleteOne({ _id: id });
  await recordAudit({ actor: ctx.actor, entity: "deals", entityId: id, action: "delete", before, requestId: ctx.requestId });
  emit("deal.deleted", tid(), { dealId: String(id) });
}

/**
 * Moves a deal to another stage in one atomic update (history, status and timestamps together).
 * Moving to a lost stage needs a reason. Moving within the same stage only changes `position`.
 */
export async function moveDeal(id, { stageId, lostReason, position }, ctx, scope = {}) {
  const deal = await getDeal(id, scope);
  const pipeline = await getPipeline(deal.pipelineId);
  const to = findStage(pipeline, stageId);
  if (!to) throw new BadRequestError("Stage does not belong to this deal's pipeline");
  if (String(deal.stageId) === String(stageId)) {
    if (position !== undefined) await Deal.updateOne({ _id: id }, { $set: { position } });
    return { ...deal, ...(position !== undefined && { position }) };
  }
  if (to.kind === "lost" && !lostReason) throw new BadRequestError("A lost reason is required");

  const now = new Date();
  const toId = oid(to._id);
  const closed = to.kind !== "open";
  const updated = await Deal.findOneAndUpdate(
    { _id: id, stageId: deal.stageId }, // guard: fails if someone else moved it meanwhile
    [{
      $set: {
        stageHistory: { $concatArrays: [
          { $map: { input: { $ifNull: ["$stageHistory", []] }, as: "h", in: { $cond: [{ $eq: [{ $ifNull: ["$$h.leftAt", null] }, null] }, { $mergeObjects: ["$$h", { leftAt: now }] }, "$$h"] } } },
          [{ stageId: toId, enteredAt: now, leftAt: null }],
        ] },
        stageId: toId, status: to.kind, stageEnteredAt: now, updatedAt: now,
        lostReason: to.kind === "lost" ? lostReason : null,
        closedAt: closed ? now : null,
        ...(position !== undefined && { position }),
      },
    }],
    { returnDocument: "after", updatePipeline: true },
  ).lean();
  if (!updated) throw new BadRequestError("Deal was moved by someone else. Refresh and retry.");

  const from = findStage(pipeline, deal.stageId);
  await recordAudit({ actor: ctx.actor, entity: "deals", entityId: id, action: "update", before: deal, after: updated, requestId: ctx.requestId });
  if (deal.contactId) {
    await Activity.create({ type: "event", contactId: deal.contactId, dealId: id, title: `Deal "${deal.title}" moved to ${to.name}`, data: { type: "deal.stage_changed", from: from?.name, to: to.name }, source: ctx.source ?? "ui" });
    if (to.kind === "won") await Contact.updateOne({ _id: deal.contactId, lifecycleStage: { $ne: "customer" } }, { $set: { lifecycleStage: "customer" } });
  }
  emit("deal.stage_changed", tid(), { dealId: String(id), contactId: deal.contactId && String(deal.contactId), from: from?.name, to: to.name, status: to.kind, value: deal.value });
  return updated;
}

/** Cursor-paginated deal list with whitelisted filters. */
export async function listDeals(q, scope = {}) {
  const f = { ...scope };
  for (const k of ["pipelineId", "stageId", "status", "contactId", "ownerId"]) if (q[k] && !(k === "ownerId" && scope.ownerId)) f[k] = q[k];
  if (q.q) f.title = { $regex: escapeRe(q.q), $options: "i" };
  return paginate(Deal, { filter: f, limit: q.limit, cursor: q.cursor });
}

/**
 * Kanban data: per stage count, total and weighted value (one aggregation) plus the top cards.
 * Won and lost columns show only recent cards.
 */
export async function board(pipelineId, scope = {}) {
  const pipeline = await getPipeline(pipelineId);
  const match = { pipelineId: oid(pipelineId), ...(scope.ownerId && { ownerId: oid(scope.ownerId) }) };
  const totals = await Deal.aggregate([{ $match: match }, { $group: { _id: "$stageId", count: { $sum: 1 }, value: { $sum: "$value" } } }]);
  const byStage = new Map(totals.map((t) => [String(t._id), t]));
  const columns = await Promise.all(pipeline.stages.map(async (s) => {
    const t = byStage.get(String(s._id)) ?? { count: 0, value: 0 };
    const cards = await Deal.find({ pipelineId, stageId: s._id, ...scope }).sort(s.kind === "open" ? { position: 1 } : { closedAt: -1 }).limit(s.kind === "open" ? 100 : 20).lean();
    return { stage: { id: String(s._id), name: s.name, probability: s.probability, kind: s.kind }, count: t.count, value: t.value, weighted: Math.round((t.value * s.probability) / 100), deals: cards.map((d) => presentDeal(d, pipeline.rotDays)), hasMore: t.count > cards.length };
  }));
  return { pipeline: { id: String(pipeline._id), name: pipeline.name, rotDays: pipeline.rotDays, lostReasons: pipeline.lostReasons }, columns };
}

/** Weighted pipeline by expected close month, from open deals only (aggregated in MongoDB). */
export async function forecast(pipelineId, scope = {}) {
  const match = { status: "open", ...(pipelineId && { pipelineId: oid(pipelineId) }), ...(scope.ownerId && { ownerId: oid(scope.ownerId) }) };
  const rows = await Deal.aggregate([
    { $match: match },
    { $group: { _id: { pipelineId: "$pipelineId", stageId: "$stageId", month: { $cond: [{ $ifNull: ["$expectedCloseDate", false] }, { $dateToString: { format: "%Y-%m", date: "$expectedCloseDate" } }, "none"] } }, value: { $sum: "$value" }, count: { $sum: 1 } } },
  ]);
  const pipelines = new Map((await Pipeline.find().lean()).map((p) => [String(p._id), p]));
  const months = new Map();
  let total = 0, weighted = 0, count = 0;
  for (const r of rows) {
    const prob = findStage(pipelines.get(String(r._id.pipelineId)) ?? { stages: [] }, r._id.stageId)?.probability ?? 0;
    const w = (r.value * prob) / 100;
    const m = months.get(r._id.month) ?? { month: r._id.month, value: 0, weighted: 0, count: 0 };
    m.value += r.value; m.weighted += w; m.count += r.count;
    months.set(r._id.month, m);
    total += r.value; weighted += w; count += r.count;
  }
  const list = [...months.values()].map((m) => ({ ...m, weighted: Math.round(m.weighted) })).sort((a, b) => (a.month === "none" ? 1 : b.month === "none" ? -1 : a.month.localeCompare(b.month)));
  return { total, weighted: Math.round(weighted), count, months: list };
}

/** Average days deals spend in each stage (finished visits) and how many are there now. */
export async function stageDurations(pipelineId) {
  const pipeline = await getPipeline(pipelineId);
  const rows = await Deal.aggregate([
    { $match: { pipelineId: oid(pipelineId) } },
    { $unwind: "$stageHistory" },
    { $project: { stageId: "$stageHistory.stageId", done: { $cond: [{ $ifNull: ["$stageHistory.leftAt", false] }, 1, 0] }, ms: { $subtract: [{ $ifNull: ["$stageHistory.leftAt", "$$NOW"] }, "$stageHistory.enteredAt"] } } },
    { $group: { _id: "$stageId", visits: { $sum: 1 }, finished: { $sum: "$done" }, finishedMs: { $sum: { $cond: [{ $eq: ["$done", 1] }, "$ms", 0] } }, openMs: { $sum: { $cond: [{ $eq: ["$done", 0] }, "$ms", 0] } }, current: { $sum: { $cond: [{ $eq: ["$done", 0] }, 1, 0] } } } },
  ]);
  const by = new Map(rows.map((r) => [String(r._id), r]));
  return pipeline.stages.map((s) => {
    const r = by.get(String(s._id));
    return { stageId: String(s._id), name: s.name, visits: r?.visits ?? 0, current: r?.current ?? 0, avgDays: r?.finished ? +(r.finishedMs / r.finished / DAY).toFixed(1) : null, avgCurrentDays: r?.current ? +(r.openMs / r.current / DAY).toFixed(1) : null };
  });
}

/** Open deals sitting in a stage longer than their pipeline's rotDays. Used by the dashboard and the scheduler. */
export async function rottingDeals(scope = {}, limit = 100) {
  const out = [];
  for (const p of await Pipeline.find().lean()) {
    const cutoff = new Date(Date.now() - p.rotDays * DAY);
    const rows = await Deal.find({ pipelineId: p._id, status: "open", stageEnteredAt: { $lt: cutoff }, ...scope }).sort({ stageEnteredAt: 1 }).limit(limit).lean();
    out.push(...rows.map((d) => ({ ...presentDeal(d, p.rotDays), daysInStage: Math.floor((Date.now() - d.stageEnteredAt) / DAY) })));
  }
  return out.sort((a, b) => b.daysInStage - a.daysInStage).slice(0, limit);
}
