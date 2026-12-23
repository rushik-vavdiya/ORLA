import { Tenant } from "../modules/tenants/tenant.model.js";
import { Automation, AutomationRun } from "../modules/automations/automation.models.js";
import { Contact } from "../modules/contacts/contact.model.js";
import { Deal } from "../modules/deals/deal.model.js";
import { Pipeline } from "../modules/deals/pipeline.model.js";
import { Activity } from "../modules/activities/activity.model.js";
import { startRun } from "../modules/automations/automation.engine.js";
import { emit } from "../utils/bus.js";
import { runWithTenant, currentTenantId } from "../utils/tenantContext.js";
import { sweepAbandonedCarts } from "../modules/orders/order.service.js";
import { sweepSla } from "../modules/tickets/ticket.service.js";
import { computeRfm } from "../modules/ecommerce/ecommerce.service.js";
import { logger } from "../config/logger.js";

const DAY = 86_400_000;

/** Contacts quiet for N days that this automation has not already handled. Aggregated in MongoDB. */
async function quietContacts(automation, days) {
  const cutoff = new Date(Date.now() - days * DAY);
  const since = new Date(Date.now() - Math.max(automation.reentryDays || days, 1) * DAY);
  return Contact.aggregate([
    { $match: { mergedInto: null, lastActivityAt: { $lt: cutoff } } },
    { $lookup: { from: AutomationRun.collection.name, let: { cid: "$_id" }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$contactId", "$$cid"] }, { $eq: ["$automationId", automation._id] }, { $gte: ["$startedAt", since] }] } } }, { $limit: 1 }], as: "r" } },
    { $match: { r: { $size: 0 } } },
    { $limit: 200 },
    { $project: { lastActivityAt: 1 } },
  ]);
}

let purgedAt = new Map();
async function purgeOld() {
  const id = String(currentTenantId());
  if (Date.now() - (purgedAt.get(id) ?? 0) < DAY) return;
  purgedAt.set(id, Date.now());
  const days = (await Tenant.findById(id).select("retentionDays").lean())?.retentionDays ?? 730;
  await Activity.deleteMany({ type: { $in: ["event", "page"] }, occurredAt: { $lt: new Date(Date.now() - days * DAY) } });
}

async function tickTenant() {
  // 0. Commerce and support sweeps (each claims atomically, so a repeat pass does nothing)
  await sweepAbandonedCarts();
  await sweepSla();
  const last = (await Tenant.findById(currentTenantId()).select("settings").lean())?.settings?.rfmComputedAt;
  if (!last || Date.now() - last > DAY) await computeRfm();
  // Retention: noisy tracking data (events, page views) older than the workspace limit is deleted once a day
  await purgeOld();

  // 1. "No activity for N days" automations
  for (const a of await Automation.find({ active: true, "trigger.type": "no_activity" }).lean()) {
    for (const c of await quietContacts(a, a.trigger.config.days)) {
      await startRun(a, { contactId: c._id, eventName: "scheduler.no_activity", eventId: `noact:${c._id}:${c.lastActivityAt.getTime()}`, payload: { days: a.trigger.config.days } });
    }
  }
  // 2. Rotting deals: one alert per stage visit
  for (const p of await Pipeline.find().select("rotDays").lean()) {
    const deals = await Deal.find({ pipelineId: p._id, status: "open", stageEnteredAt: { $lt: new Date(Date.now() - p.rotDays * DAY) }, $expr: { $ne: ["$rotAlertedFor", "$stageEnteredAt"] } }).limit(100).lean();
    for (const d of deals) {
      await Deal.updateOne({ _id: d._id }, { $set: { rotAlertedFor: d.stageEnteredAt } });
      emit("deal.rotting", String(d.tenantId), { dealId: String(d._id), contactId: d.contactId && String(d.contactId), ownerId: d.ownerId && String(d.ownerId), days: Math.floor((Date.now() - d.stageEnteredAt) / DAY) });
      if (d.ownerId) emit("notification", String(d.tenantId), { userId: String(d.ownerId), kind: "deal_rotting", title: `Deal "${d.title}" has not moved for ${Math.floor((Date.now() - d.stageEnteredAt) / DAY)} days`, dealId: String(d._id) });
    }
  }
  // 3. Task reminders, once each
  const due = await Activity.find({ remindAt: { $lte: new Date() }, reminderSentAt: { $exists: false }, doneAt: { $exists: false }, type: { $in: ["task", "call", "meeting"] } }).limit(200).lean();
  for (const t of due) {
    const claimed = await Activity.updateOne({ _id: t._id, reminderSentAt: { $exists: false } }, { $set: { reminderSentAt: new Date() } });
    if (claimed.modifiedCount && t.assigneeId) emit("notification", String(t.tenantId), { userId: String(t.assigneeId), kind: "reminder", title: `Reminder: ${t.title}`, activityId: String(t._id), contactId: t.contactId && String(t.contactId) });
  }
}

/** One scheduler pass over every tenant. Each step is idempotent, so overlapping passes are harmless. */
export async function tick() {
  for (const t of await Tenant.find().select("_id").lean()) {
    try { await runWithTenant(t._id, tickTenant); } catch (err) { logger.error({ err: err.message, tenant: String(t._id) }, "scheduler tenant pass failed"); }
  }
}

let timer = null;
export function startScheduler({ intervalMs = 60_000 } = {}) {
  if (timer) return;
  timer = setInterval(() => tick().catch((err) => logger.error({ err: err.message }, "scheduler tick failed")), intervalMs);
  timer.unref?.();
}
export function stopScheduler() { if (timer) clearInterval(timer); timer = null; }
