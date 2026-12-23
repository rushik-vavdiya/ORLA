import { Activity } from "./activity.model.js";
import { Contact } from "../contacts/contact.model.js";
import { User } from "../users/user.model.js";
import { recordAudit } from "../audit/audit.service.js";
import { emit } from "../../utils/bus.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { NotFoundError } from "../../utils/errors.js";

const DAY = 86_400_000;
const tid = () => currentTenantId();

/** @mention tokens ("@ravi") resolved to users by first-name prefix. Max 10 per note. */
export async function resolveMentions(body = "") {
  const names = [...new Set([...body.matchAll(/(?:^|\s)@([\p{L}\d_.-]{2,40})/gu)].map((m) => m[1].toLowerCase()))].slice(0, 10);
  if (!names.length) return [];
  const users = await User.find({ active: true }).select("name").lean();
  return names.map((n) => users.find((u) => u.name.toLowerCase().split(/\s+/)[0] === n || u.name.toLowerCase().replace(/\s+/g, "") === n)?._id).filter(Boolean);
}

export const nextDue = (from, { freq, interval = 1 }) => {
  const d = new Date(from);
  if (freq === "daily") d.setUTCDate(d.getUTCDate() + interval);
  else if (freq === "weekly") d.setUTCDate(d.getUTCDate() + 7 * interval);
  else d.setUTCMonth(d.getUTCMonth() + interval);
  return d;
};

const actorId = (ctx) => (ctx.actor?.kind === "user" ? ctx.actor.id : undefined);

/** Creates a note, call, meeting or task. Assignee defaults to the acting user. */
export async function createActivity(input, ctx) {
  const mentions = input.type === "note" || input.body ? await resolveMentions(input.body) : [];
  const a = await Activity.create({ ...input, mentions, actorId: actorId(ctx), assigneeId: input.assigneeId ?? actorId(ctx), source: ctx.source ?? "ui" });
  await recordAudit({ actor: ctx.actor, entity: "activities", entityId: a._id, action: "create", after: a, requestId: ctx.requestId });
  if (input.contactId && input.type !== "task") await Contact.updateOne({ _id: input.contactId }, { $set: { lastActivityAt: a.occurredAt } });
  emit("activity.created", tid(), { activityId: String(a._id), type: a.type, contactId: a.contactId && String(a.contactId) });
  for (const u of mentions) emit("notification", tid(), { userId: String(u), kind: "mention", title: "You were mentioned", activityId: String(a._id), contactId: a.contactId && String(a.contactId) });
  if (a.assigneeId && String(a.assigneeId) !== String(actorId(ctx)) && a.type === "task") emit("notification", tid(), { userId: String(a.assigneeId), kind: "task_assigned", title: `Task assigned: ${a.title}`, activityId: String(a._id) });
  return a.toObject();
}

export async function getActivity(id, scope = {}) {
  const a = await Activity.findOne({ _id: id, type: { $in: ["note", "call", "meeting", "task"] }, ...scope }).lean();
  if (!a) throw new NotFoundError("Activity not found");
  return a;
}

export async function updateActivity(id, patch, ctx, scope = {}) {
  const before = await getActivity(id, scope);
  const { recurrence, ...rest } = patch;
  const update = { $set: rest, ...(recurrence === null && { $unset: { recurrence: "" } }) };
  if (recurrence) update.$set.recurrence = recurrence;
  if (rest.body !== undefined) update.$set.mentions = await resolveMentions(rest.body);
  const after = await Activity.findOneAndUpdate({ _id: id }, update, { returnDocument: "after", runValidators: true }).lean();
  await recordAudit({ actor: ctx.actor, entity: "activities", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  return after;
}

export async function deleteActivity(id, ctx, scope = {}) {
  const before = await getActivity(id, scope);
  await Activity.deleteOne({ _id: id });
  await recordAudit({ actor: ctx.actor, entity: "activities", entityId: id, action: "delete", before, requestId: ctx.requestId });
}

/**
 * Marks a task done. Safe to call twice. A recurring task spawns exactly one next occurrence,
 * guarded by an atomic flag so concurrent completions cannot duplicate it.
 * @returns {Promise<{task:object, next:object|null}>}
 */
export async function completeTask(id, ctx, scope = {}) {
  await getActivity(id, scope);
  const now = new Date();
  const done = await Activity.findOneAndUpdate({ _id: id, type: "task", doneAt: { $exists: false } }, { $set: { doneAt: now } }, { returnDocument: "after" }).lean();
  const task = done ?? (await Activity.findById(id).lean());
  if (done) emit("task.completed", tid(), { activityId: String(id), contactId: task.contactId && String(task.contactId) });
  let next = null;
  if (task.type === "task" && task.recurrence?.freq && task.doneAt) {
    const claimed = await Activity.findOneAndUpdate({ _id: id, nextCreated: { $ne: true } }, { $set: { nextCreated: true } }, { returnDocument: "after" }).lean();
    if (claimed) {
      const due = nextDue(task.dueAt ?? now, task.recurrence);
      if (!task.recurrence.until || due <= task.recurrence.until) {
        const { _id, doneAt, nextCreated, createdAt, updatedAt, occurredAt, ...copy } = task; // eslint-disable-line no-unused-vars
        const shift = task.remindAt && task.dueAt ? due.getTime() - task.dueAt.getTime() : null;
        next = (await Activity.create({ ...copy, dueAt: due, remindAt: shift !== null ? new Date(task.remindAt.getTime() + shift) : undefined, nextCreated: false })).toObject();
      }
    }
  }
  return { task, next };
}

export async function reopenTask(id, ctx, scope = {}) {
  await getActivity(id, scope);
  return Activity.findOneAndUpdate({ _id: id, type: "task" }, { $unset: { doneAt: "" } }, { returnDocument: "after" }).lean();
}

/** Whitelisted list for tasks, calls, meetings and the calendar (range on dueAt). */
export async function listActivities(q, user, scope = {}) {
  const now = new Date();
  const f = { type: { $in: q.type ? [q.type] : ["note", "call", "meeting", "task"] }, ...scope };
  if (q.assigneeId && !scope.assigneeId) f.assigneeId = q.assigneeId === "me" ? user.id : q.assigneeId;
  if (q.contactId) f.contactId = q.contactId;
  if (q.dealId) f.dealId = q.dealId;
  if (q.status === "done") f.doneAt = { $exists: true };
  if (q.status === "open") { f.doneAt = { $exists: false }; f.type = { $in: ["task", "call", "meeting"] }; }
  if (q.status === "overdue") { f.doneAt = { $exists: false }; f.dueAt = { $lt: now }; }
  if (q.from || q.to) f.dueAt = { ...f.dueAt, ...(q.from && { $gte: q.from }), ...(q.to && { $lt: q.to }) };
  const rows = await Activity.find(f).sort({ dueAt: 1, _id: 1 }).limit(q.limit).lean();
  return rows.map((a) => ({ ...a, overdue: !a.doneAt && !!a.dueAt && a.dueAt < now }));
}

/**
 * "Today" focus view for a user: overdue, due today (client passes its local day bounds),
 * reminders that fired, and the next 7 days.
 */
export async function todayView(user, { from, to } = {}) {
  const start = from ?? new Date(new Date().setUTCHours(0, 0, 0, 0));
  const end = to ?? new Date(start.getTime() + DAY);
  const mine = { assigneeId: user.id, doneAt: { $exists: false }, type: { $in: ["task", "call", "meeting"] } };
  const [overdue, today, reminders, upcoming] = await Promise.all([
    Activity.find({ ...mine, dueAt: { $lt: start } }).sort({ dueAt: 1 }).limit(100).lean(),
    Activity.find({ ...mine, dueAt: { $gte: start, $lt: end } }).sort({ dueAt: 1 }).limit(100).lean(),
    Activity.find({ ...mine, remindAt: { $lte: new Date() }, $or: [{ dueAt: { $gte: end } }, { dueAt: { $exists: false } }] }).sort({ remindAt: 1 }).limit(50).lean(),
    Activity.find({ ...mine, dueAt: { $gte: end, $lt: new Date(end.getTime() + 7 * DAY) } }).sort({ dueAt: 1 }).limit(100).lean(),
  ]);
  return { overdue, today, reminders, upcoming, counts: { overdue: overdue.length, today: today.length, reminders: reminders.length, upcoming: upcoming.length } };
}
