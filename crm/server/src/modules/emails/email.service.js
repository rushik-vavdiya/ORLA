import crypto from "node:crypto";
import { EmailMessage, EmailTemplate } from "./email.models.js";
import { getMailer } from "./transport.js";
import { cleanHtml, toText, trackLinks } from "./html.js";
import { render } from "../../utils/template.js";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { Contact } from "../contacts/contact.model.js";
import { Activity } from "../activities/activity.model.js";
import { Tenant } from "../tenants/tenant.model.js";
import { emit } from "../../utils/bus.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId, runWithTenant } from "../../utils/tenantContext.js";
import { AppError, BadRequestError, NotFoundError } from "../../utils/errors.js";
import mongoose from "mongoose";

const tid = () => currentTenantId();
const token = () => crypto.randomBytes(24).toString("base64url");
const domainOf = (from) => from.match(/@([^>\s]+)/)?.[1] ?? "crm.local";

/** Variables available to templates for one contact. */
export function contactVars(contact, extra = {}) {
  const c = contact.toObject ? contact.toObject() : contact;
  return { firstName: c.firstName ?? "", lastName: c.lastName ?? "", fullName: [c.firstName, c.lastName].filter(Boolean).join(" "), email: c.email ?? "", phone: c.phone ?? "", city: c.city ?? "", country: c.country ?? "", customFields: c.customFields ?? {}, ...extra };
}

export const unsubscribeUrl = (tok) => `${env.publicUrl}/e/u/${tok}`;

/**
 * Renders, tracks and sends one email to a contact. Stores the message and a timeline entry.
 * Re-sending an existing queued message (campaign retry) reuses its row, so it never duplicates.
 * @param {{contact:object, subject:string, bodyHtml:string, kind?:string, campaignId?:string, templateId?:string, threadId?:string, inReplyTo?:string, sentBy?:string, marketing?:boolean, extraVars?:object}} o
 * @returns {Promise<object>} the stored message (status sent | failed)
 */
export async function sendEmail(o) {
  const { contact } = o;
  if (!contact.email) throw new BadRequestError("Contact has no email address");
  const mailer = await getMailer();
  const tenant = await Tenant.findById(tid()).lean();

  // 1. Reuse or create the message row first, so a crash mid-send leaves a retryable record
  const existing = o.campaignId ? { campaignId: o.campaignId, contactId: contact._id, direction: "out" } : o.dedupeKey ? { dedupeKey: o.dedupeKey } : null;
  let msg = existing ? await EmailMessage.findOne(existing) : null;
  if (msg?.status === "sent") return msg;
  if (!msg) {
    try {
      msg = await EmailMessage.create({ contactId: contact._id, kind: o.kind ?? "one_to_one", campaignId: o.campaignId, dedupeKey: o.dedupeKey, templateId: o.templateId, status: "queued", trackingToken: token(), sentBy: o.sentBy, from: mailer.from, to: contact.email });
    } catch (e) {
      if (e.code === 11000 && existing) return EmailMessage.findOne(existing);
      throw e;
    }
  }
  msg.threadId ??= o.threadId ?? msg._id;

  // 2. Render with escaped variables, sanitise, track
  const unsub = unsubscribeUrl(msg.trackingToken);
  const vars = contactVars(contact, { unsubscribeUrl: unsub, tenantName: tenant?.name ?? "", ...o.extraVars });
  const subject = render(o.subject, vars).replace(/[\r\n]+/g, " ").slice(0, 300);
  let html = cleanHtml(render(o.bodyHtml, vars, { html: true, raw: ["unsubscribeUrl"] }));
  const tracked = trackLinks(html, env.publicUrl, msg.trackingToken, [env.publicUrl, "mailto:"]);
  html = tracked.html;
  if (o.marketing && !/\/e\/u\//.test(html)) html += `<p style="font-size:12px;color:#777;margin-top:24px">You receive this because you subscribed to ${render("{{tenantName}}", vars, { html: true })}. <a href="${unsub}">Unsubscribe</a></p>`;
  html += `<img src="${env.publicUrl}/e/o/${msg.trackingToken}.gif" width="1" height="1" alt="" style="display:none">`;
  const text = toText(html);

  const messageId = `<${crypto.randomBytes(12).toString("hex")}@${domainOf(mailer.from)}>`;
  Object.assign(msg, { subject, bodyHtml: html, bodyText: text, messageId, inReplyTo: o.inReplyTo, links: tracked.links });

  // 3. Send
  try {
    await mailer.transport.sendMail({
      from: mailer.from, to: contact.email, subject, html, text, messageId, inReplyTo: o.inReplyTo, references: o.inReplyTo, replyTo: mailer.replyTo,
      ...(o.marketing && { headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
    });
    Object.assign(msg, { status: "sent", sentAt: new Date(), error: undefined });
  } catch (err) {
    Object.assign(msg, { status: "failed", error: String(err.message).slice(0, 300) });
    logger.warn({ err: err.message, to: "redacted" }, "email send failed");
  }
  await msg.save();

  if (msg.status === "sent") {
    await Activity.create({ type: "email", contactId: contact._id, title: subject, data: { messageId: String(msg._id), direction: "out", kind: msg.kind, campaignId: o.campaignId && String(o.campaignId) }, actorId: o.sentBy, source: "email" });
    await Contact.updateOne({ _id: contact._id }, { $set: { lastActivityAt: new Date() } });
    emit("email.sent", tid(), { contactId: String(contact._id), messageId: String(msg._id), campaignId: o.campaignId && String(o.campaignId) });
  }
  return msg;
}

/** 1:1 email from the UI. A failed send is stored and reported as 502. */
export async function sendOneToOne({ contactId, subject, bodyHtml, templateId, threadId, inReplyTo }, user) {
  const contact = await Contact.findOne({ _id: contactId, mergedInto: null });
  if (!contact) throw new NotFoundError("Contact not found");
  const msg = await sendEmail({ contact, subject, bodyHtml, templateId, threadId, inReplyTo, sentBy: user.id });
  if (msg.status === "failed") throw new AppError(502, "email_failed", `Email could not be sent: ${msg.error}`, { messageId: String(msg._id) });
  return msg;
}

/**
 * Stores an inbound email (from any inbound-mail provider or the public API) and threads it:
 * by In-Reply-To message id first, then by contact + normalised subject. Unknown senders become contacts.
 */
export async function receiveEmail({ from, subject = "(no subject)", text, html, messageId, inReplyTo }, ctx) {
  const { upsertContact } = await import("../contacts/contact.service.js");
  if (messageId && (await EmailMessage.exists({ messageId, direction: "in" }))) return { duplicate: true };
  const { contact } = await upsertContact({ email: from.toLowerCase() }, { ...ctx, source: "email" });
  const clean = html ? cleanHtml(html) : undefined;
  let threadId;
  if (inReplyTo) threadId = (await EmailMessage.findOne({ messageId: inReplyTo }).select("threadId").lean())?.threadId;
  if (!threadId) {
    const norm = subject.replace(/^(\s*(re|fwd?|aw):\s*)+/i, "").trim();
    const prior = await EmailMessage.findOne({ contactId: contact._id, subject: { $regex: `^(re: *)*${norm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } }).sort({ createdAt: -1 }).select("threadId").lean();
    threadId = prior?.threadId;
  }
  const msg = await EmailMessage.create({ contactId: contact._id, direction: "in", kind: "inbound", status: "received", subject: subject.slice(0, 300), bodyHtml: clean, bodyText: (text ?? toText(clean ?? "")).slice(0, 50_000), from, messageId, inReplyTo, threadId, sentAt: new Date() });
  if (!msg.threadId) { msg.threadId = msg._id; await msg.save(); }
  await Activity.create({ type: "email", contactId: contact._id, title: subject.slice(0, 300), data: { messageId: String(msg._id), direction: "in" }, source: "email" });
  await Contact.updateOne({ _id: contact._id }, { $set: { lastActivityAt: new Date() } });
  emit("email.received", tid(), { contactId: String(contact._id), messageId: String(msg._id), threadId: String(msg.threadId) });
  return { message: msg.toObject(), contactId: String(contact._id) };
}

/** Threads for the inbox: latest message, count and unread-style flags, one aggregation. */
export async function listThreads({ contactId, limit = 30, before } = {}) {
  const match = { ...(contactId && { contactId: new mongoose.Types.ObjectId(contactId) }), ...(before && { createdAt: { $lt: new Date(before) } }) };
  const rows = await EmailMessage.aggregate([
    { $match: match },
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$threadId", last: { $first: "$$ROOT" }, count: { $sum: 1 }, inbound: { $sum: { $cond: [{ $eq: ["$direction", "in"] }, 1, 0] } }, opens: { $sum: "$openCount" } } },
    { $sort: { "last.createdAt": -1 } },
    { $limit: limit },
    { $project: { threadId: "$_id", _id: 0, count: 1, inbound: 1, opens: 1, subject: "$last.subject", contactId: "$last.contactId", lastAt: "$last.createdAt", lastDirection: "$last.direction", snippet: { $substrCP: [{ $ifNull: ["$last.bodyText", ""] }, 0, 140] } } },
  ]);
  return rows.map((r) => ({ ...r, threadId: String(r.threadId), contactId: r.contactId && String(r.contactId) }));
}

export async function getThread(threadId) {
  const messages = await EmailMessage.find({ threadId }).sort({ createdAt: 1 }).select("-trackingToken -links").lean();
  if (!messages.length) throw new NotFoundError("Thread not found");
  return messages.map(({ _id, tenantId, ...m }) => ({ id: String(_id), ...m })); // eslint-disable-line no-unused-vars
}

/** Looks up a message by its public token. Tracking links are public, so this crosses tenants safely. */
export async function byToken(tok) {
  if (typeof tok !== "string" || tok.length < 20 || tok.length > 64) return null;
  return EmailMessage.findOne({ trackingToken: tok }).setOptions({ skipTenant: true });
}

export async function recordOpen(msg) {
  return runWithTenant(msg.tenantId, async () => {
    const first = !msg.openedAt;
    await EmailMessage.updateOne({ _id: msg._id }, { $inc: { openCount: 1 }, ...(first && { $set: { openedAt: new Date() } }) });
    if (first && msg.contactId) {
      await Activity.create({ type: "event", contactId: msg.contactId, title: `Opened: ${msg.subject}`, data: { type: "email.opened", messageId: String(msg._id), campaignId: msg.campaignId && String(msg.campaignId) }, source: "email" });
      await Contact.updateOne({ _id: msg.contactId }, { $set: { lastActivityAt: new Date() } });
      emit("email.opened", msg.tenantId, { contactId: String(msg.contactId), messageId: String(msg._id) });
    }
  });
}

export async function recordClick(msg, index) {
  return runWithTenant(msg.tenantId, async () => {
    const first = !msg.clickedAt;
    await EmailMessage.updateOne({ _id: msg._id }, { $inc: { clickCount: 1 }, $set: { clickedAt: msg.clickedAt ?? new Date(), ...(!msg.openedAt && { openedAt: new Date() }) } });
    if (first && msg.contactId) {
      await Activity.create({ type: "event", contactId: msg.contactId, title: `Clicked a link in: ${msg.subject}`, data: { type: "email.clicked", url: msg.links[index], messageId: String(msg._id) }, source: "email" });
      emit("email.clicked", msg.tenantId, { contactId: String(msg.contactId), messageId: String(msg._id), url: msg.links[index] });
    }
  });
}

/** Marks the contact unsubscribed (idempotent). */
export async function unsubscribe(msg) {
  return runWithTenant(msg.tenantId, async () => {
    if (!msg.contactId) return;
    const res = await Contact.updateOne({ _id: msg.contactId, unsubscribed: { $ne: true } }, { $set: { unsubscribed: true } });
    await EmailMessage.updateOne({ _id: msg._id }, { $set: { unsubscribedAt: msg.unsubscribedAt ?? new Date() } });
    if (res.modifiedCount) {
      await Activity.create({ type: "event", contactId: msg.contactId, title: "Unsubscribed from emails", data: { type: "contact.unsubscribed", messageId: String(msg._id) }, source: "email" });
      emit("contact.unsubscribed", msg.tenantId, { contactId: String(msg.contactId) });
    }
  });
}

export const listTemplates = () => EmailTemplate.find().sort({ name: 1 }).lean();
export const paginateMessages = (filter, q) => paginate(EmailMessage, { filter, ...q });
