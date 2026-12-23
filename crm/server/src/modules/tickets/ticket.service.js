import { Ticket, TicketMessage, CannedReply } from "./ticket.models.js";
import { dueDates, slaOf } from "./sla.js";
import { Contact } from "../contacts/contact.model.js";
import { Activity } from "../activities/activity.model.js";
import { User } from "../users/user.model.js";
import { upsertContact } from "../contacts/contact.service.js";
import { sendEmail, contactVars } from "../emails/email.service.js";
import { recordAudit } from "../audit/audit.service.js";
import { nextSeq } from "../../utils/counter.js";
import { render } from "../../utils/template.js";
import { emit } from "../../utils/bus.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

const tid = () => currentTenantId();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function presentTicket(t) {
  const { _id, tenantId, idempotencyKey, ...rest } = t.toObject ? t.toObject() : t; // eslint-disable-line no-unused-vars
  for (const k of ["contactId", "assigneeId"]) if (rest[k]) rest[k] = String(rest[k]);
  return { id: String(_id), ...rest, sla: slaOf(rest) };
}

/** Creates a ticket (idempotent with an idempotencyKey). The description becomes the first customer message. */
export async function createTicket(input, ctx) {
  if (ctx.idempotencyKey) {
    const prior = await Ticket.findOne({ idempotencyKey: ctx.idempotencyKey }).lean();
    if (prior) return { ticket: prior, replayed: true };
  }
  let { contactId } = input;
  if (input.contact) contactId = (await upsertContact(input.contact, { ...ctx, source: ctx.source ?? "api" })).contact._id;
  else if (contactId && !(await Contact.exists({ _id: contactId }))) throw new BadRequestError("Contact not found");
  if (input.assigneeId && !(await User.exists({ _id: input.assigneeId, active: true }))) throw new BadRequestError("Assignee not found");

  const { contact, ...fields } = input; // eslint-disable-line no-unused-vars
  let ticket;
  for (let attempt = 0; attempt < 3 && !ticket; attempt++) {
    try {
      ticket = await Ticket.create({ ...fields, contactId, number: await nextSeq("ticket"), ...dueDates(input.priority), lastMessageAt: new Date(), channel: input.channel ?? ctx.source ?? "manual", idempotencyKey: ctx.idempotencyKey, createdBy: ctx.actor?.kind === "user" ? ctx.actor.id : undefined });
    } catch (e) {
      if (e.code === 11000 && ctx.idempotencyKey) return { ticket: await Ticket.findOne({ idempotencyKey: ctx.idempotencyKey }).lean(), replayed: true };
      if (e.code !== 11000) throw e;
    }
  }
  if (input.description) await TicketMessage.create({ ticketId: ticket._id, kind: "customer", body: input.description, authorName: "Customer" });
  if (contactId) await Activity.create({ type: "ticket", contactId, title: `Ticket #${ticket.number}: ${ticket.subject}`, data: { ticketId: String(ticket._id), number: ticket.number, priority: ticket.priority, status: ticket.status }, source: ctx.source ?? "ui" });
  await recordAudit({ actor: ctx.actor, entity: "tickets", entityId: ticket._id, action: "create", after: { number: ticket.number, subject: ticket.subject, priority: ticket.priority }, requestId: ctx.requestId });
  emit("ticket.created", tid(), { ticketId: String(ticket._id), number: ticket.number, contactId: contactId && String(contactId), priority: ticket.priority, subject: ticket.subject });
  if (ticket.assigneeId) emit("notification", tid(), { userId: String(ticket.assigneeId), kind: "ticket_assigned", title: `Ticket #${ticket.number} assigned to you`, ticketId: String(ticket._id) });
  return { ticket: ticket.toObject(), replayed: false };
}

export async function getTicket(id, scope = {}) {
  const t = await Ticket.findOne({ _id: id, ...scope }).lean();
  if (!t) throw new NotFoundError("Ticket not found");
  return t;
}

/** Status, priority, assignee, subject and tags. Handles SLA pausing and re-planning. */
export async function updateTicket(id, patch, ctx, scope = {}) {
  const before = await getTicket(id, scope);
  if (patch.assigneeId && !(await User.exists({ _id: patch.assigneeId, active: true }))) throw new BadRequestError("Assignee not found");
  const set = { ...patch };
  const now = new Date();
  const paused = (s) => ["pending", "on_hold"].includes(s);
  if (patch.status && patch.status !== before.status) {
    if (paused(patch.status) && !before.pausedAt) set.pausedAt = now;
    if (!paused(patch.status) && before.pausedAt) { set.resolutionDueAt = new Date(before.resolutionDueAt.getTime() + (now - before.pausedAt)); set.pausedAt = null; }
    if (["solved", "closed"].includes(patch.status)) { set.resolvedAt = before.resolvedAt ?? now; if (before.pausedAt) set.pausedAt = null; }
    else if (before.resolvedAt) set.resolvedAt = null; // reopened
  }
  if (patch.priority && patch.priority !== before.priority) Object.assign(set, dueDates(patch.priority, before.createdAt), before.firstRespondedAt && { firstResponseDueAt: before.firstResponseDueAt });
  const after = await Ticket.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: "after", runValidators: true }).lean();
  await recordAudit({ actor: ctx.actor, entity: "tickets", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  emit("ticket.updated", tid(), { ticketId: String(id), number: after.number, contactId: after.contactId && String(after.contactId), changes: Object.keys(patch), status: after.status, priority: after.priority });
  if (patch.assigneeId && String(patch.assigneeId) !== String(before.assigneeId) && String(patch.assigneeId) !== ctx.actor?.id) emit("notification", tid(), { userId: String(patch.assigneeId), kind: "ticket_assigned", title: `Ticket #${after.number} assigned to you`, ticketId: String(id) });
  return after;
}

/**
 * Adds an agent reply or an internal note. Public replies are emailed to the contact (a mail failure
 * never loses the reply: it is stored and flagged), set the first-response time and put the ticket
 * on "pending" (waiting for the customer) unless a status is given. Internal notes never leave the CRM.
 */
export async function reply(id, { body, internal, cannedId, status }, user, ctx, scope = {}) {
  const t = await getTicket(id, scope);
  const contact = t.contactId ? await Contact.findById(t.contactId) : null;
  if (cannedId) {
    const c = await CannedReply.findById(cannedId).lean();
    if (!c) throw new NotFoundError("Canned reply not found");
    body = render(c.body, { ...(contact ? contactVars(contact) : {}), agent: user.name, ticketNumber: t.number });
  }
  const msg = await TicketMessage.create({ ticketId: id, kind: internal ? "internal" : "agent", authorId: user.id, authorName: user.name, body });
  const now = new Date();
  const set = { lastMessageAt: now };
  if (!internal) {
    if (!t.firstRespondedAt) set.firstRespondedAt = now;
    if (contact?.email) {
      const mail = await sendEmail({ contact, subject: `Re: [#${t.number}] ${t.subject}`, bodyHtml: `<p>${body.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/\n/g, "<br>")}</p>`, sentBy: user.id, kind: "one_to_one" });
      await TicketMessage.updateOne({ _id: msg._id }, { $set: { emailed: mail.status === "sent", ...(mail.error && { emailError: mail.error }) } });
    }
    emit("ticket.updated", tid(), { ticketId: String(id), number: t.number, changes: ["reply"], contactId: t.contactId && String(t.contactId) });
  }
  await Ticket.updateOne({ _id: id }, { $set: set });
  const target = status ?? (!internal && t.status === "open" ? "pending" : undefined);
  const updated = target && target !== t.status ? await updateTicket(id, { status: target }, ctx, scope) : await getTicket(id);
  return { message: (await TicketMessage.findById(msg._id).lean()), ticket: updated };
}

/** A customer message (inbound email or API): stored, and wakes up a waiting or solved ticket. */
export async function customerMessage(id, body, authorName, ctx) {
  const t = await getTicket(id);
  const msg = await TicketMessage.create({ ticketId: id, kind: "customer", body, authorName });
  await Ticket.updateOne({ _id: id }, { $set: { lastMessageAt: new Date() } });
  if (["pending", "on_hold", "solved"].includes(t.status)) await updateTicket(id, { status: "open" }, ctx);
  return msg.toObject();
}

export async function listTickets(q, user, extraScope = {}) {
  const f = { ...extraScope };
  for (const k of ["status", "priority", "contactId"]) if (q[k]) f[k] = q[k];
  if (q.assigneeId === "me") f.assigneeId = user.id;
  else if (q.assigneeId === "unassigned") f.assigneeId = null;
  else if (q.assigneeId) f.assigneeId = q.assigneeId;
  if (q.q) f.$or = [{ subject: { $regex: escapeRe(q.q), $options: "i" } }, ...(/^#?\d+$/.test(q.q) ? [{ number: Number(q.q.replace("#", "")) }] : [])];
  if (q.breached) f.$and = [{ status: { $nin: ["solved", "closed"] } }, { $or: [{ "breached.firstResponse": true }, { "breached.resolution": true }] }];
  return paginate(Ticket, { filter: f, limit: q.limit, cursor: q.cursor });
}

export async function counts(extraScope = {}) {
  const rows = await Ticket.aggregate([{ $match: extraScope }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
  const out = Object.fromEntries(["open", "pending", "on_hold", "solved", "closed"].map((s) => [s, 0]));
  for (const r of rows) out[r._id] = r.n;
  return out;
}

export const messages = (ticketId) => TicketMessage.find({ ticketId }).sort({ createdAt: 1 }).lean();

/** Flags tickets whose SLA timer ran out, once each, and notifies the assignee. Run by the scheduler. */
export async function sweepSla(limit = 200) {
  const now = new Date();
  let n = 0;
  const open = { status: { $in: ["open"] } };
  const jobs = [
    ["firstResponse", { ...open, firstRespondedAt: null, firstResponseDueAt: { $lt: now }, "breached.firstResponse": false }],
    ["resolution", { ...open, resolutionDueAt: { $lt: now }, "breached.resolution": false }],
  ];
  for (const [kind, filter] of jobs) {
    for (const t of await Ticket.find(filter).limit(limit).lean()) {
      const claimed = await Ticket.updateOne({ _id: t._id, [`breached.${kind}`]: false }, { $set: { [`breached.${kind}`]: true } });
      if (!claimed.modifiedCount) continue;
      n++;
      emit("ticket.sla_breached", tid(), { ticketId: String(t._id), number: t.number, kind, priority: t.priority });
      if (t.assigneeId) emit("notification", tid(), { userId: String(t.assigneeId), kind: "sla_breach", title: `SLA breached on ticket #${t.number} (${kind === "firstResponse" ? "first response" : "resolution"})`, ticketId: String(t._id) });
    }
  }
  return n;
}
