import { Campaign } from "./campaign.model.js";
import { EmailMessage } from "../emails/email.models.js";
import { Contact } from "../contacts/contact.model.js";
import { getSegment, audienceFilter } from "../segments/segment.service.js";
import { sendEmail, contactVars, unsubscribeUrl } from "../emails/email.service.js";
import { getMailer } from "../emails/transport.js";
import { cleanHtml, toText } from "../emails/html.js";
import { render } from "../../utils/template.js";
import { enqueue, registerHandler } from "../../jobs/queue.js";
import { recordAudit } from "../audit/audit.service.js";
import { emit } from "../../utils/bus.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { BadRequestError, ConflictError, NotFoundError } from "../../utils/errors.js";
import mongoose from "mongoose";

const BATCH = 100;
const tid = () => currentTenantId();

export async function getCampaign(id) {
  const c = await Campaign.findById(id).lean();
  if (!c) throw new NotFoundError("Campaign not found");
  return c;
}

/**
 * Who would receive this campaign right now: the segment minus unsubscribed contacts,
 * contacts without an email and (by default) contacts without marketing consent.
 */
export async function audience(campaign) {
  const seg = await getSegment(campaign.segmentId);
  const base = await audienceFilter(seg);
  const filter = { $and: [base, { unsubscribed: { $ne: true } }, { email: { $type: "string" } }, ...(campaign.requireConsent ? [{ "consent.marketing": true }] : [])] };
  return { filter, base };
}

export async function audienceStats(campaign) {
  const { filter, base } = await audience(campaign);
  const [segment, eligible, unsubscribed, noEmail, noConsent] = await Promise.all([
    Contact.countDocuments(base), Contact.countDocuments(filter),
    Contact.countDocuments({ $and: [base, { unsubscribed: true }] }),
    Contact.countDocuments({ $and: [base, { email: { $not: { $type: "string" } } }] }),
    campaign.requireConsent ? Contact.countDocuments({ $and: [base, { unsubscribed: { $ne: true } }, { "consent.marketing": { $ne: true } }] }) : 0,
  ]);
  return { segment, eligible, excluded: { unsubscribed, noEmail, noConsent } };
}

/** Delivery and engagement numbers, aggregated in MongoDB. */
export async function stats(campaignId) {
  const [r] = await EmailMessage.aggregate([
    { $match: { campaignId: new mongoose.Types.ObjectId(String(campaignId)), direction: "out" } },
    { $group: { _id: null, total: { $sum: 1 }, sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } }, failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } }, opened: { $sum: { $cond: [{ $ifNull: ["$openedAt", false] }, 1, 0] } }, clicked: { $sum: { $cond: [{ $ifNull: ["$clickedAt", false] }, 1, 0] } }, unsubscribed: { $sum: { $cond: [{ $ifNull: ["$unsubscribedAt", false] }, 1, 0] } }, opens: { $sum: "$openCount" }, clicks: { $sum: "$clickCount" } } },
  ]);
  const s = r ?? { total: 0, sent: 0, failed: 0, opened: 0, clicked: 0, unsubscribed: 0, opens: 0, clicks: 0 };
  delete s._id;
  return { ...s, openRate: s.sent ? +(s.opened / s.sent).toFixed(3) : 0, clickRate: s.sent ? +(s.clicked / s.sent).toFixed(3) : 0 };
}

export async function createCampaign(input, ctx) {
  await getSegment(input.segmentId);
  const c = await Campaign.create({ ...input, bodyHtml: cleanHtml(input.bodyHtml), createdBy: ctx.actor.kind === "user" ? ctx.actor.id : undefined });
  await recordAudit({ actor: ctx.actor, entity: "campaigns", entityId: c._id, action: "create", after: c, requestId: ctx.requestId });
  return c.toObject();
}

export async function updateCampaign(id, patch, ctx) {
  const before = await getCampaign(id);
  if (before.status !== "draft") throw new ConflictError("Only draft campaigns can be edited");
  if (patch.segmentId) await getSegment(patch.segmentId);
  if (patch.bodyHtml) patch.bodyHtml = cleanHtml(patch.bodyHtml);
  const after = await Campaign.findOneAndUpdate({ _id: id, status: "draft" }, { $set: patch }, { returnDocument: "after" }).lean();
  if (!after) throw new ConflictError("Campaign is no longer a draft");
  await recordAudit({ actor: ctx.actor, entity: "campaigns", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  return after;
}

export async function deleteCampaign(id, ctx) {
  const before = await getCampaign(id);
  if (before.status !== "draft") throw new ConflictError("Only draft campaigns can be deleted");
  await Campaign.deleteOne({ _id: id });
  await recordAudit({ actor: ctx.actor, entity: "campaigns", entityId: id, action: "delete", before, requestId: ctx.requestId });
}

/** Starts now or at scheduledAt. Idempotent: starting twice queues one job. */
export async function startCampaign(id, { scheduledAt } = {}, ctx) {
  const c = await getCampaign(id);
  if (c.status !== "draft") throw new ConflictError(`Campaign is already ${c.status}`);
  const { eligible } = await audienceStats(c);
  if (!eligible) throw new BadRequestError("This audience has no eligible recipients");
  const future = scheduledAt && scheduledAt > new Date();
  const updated = await Campaign.findOneAndUpdate({ _id: id, status: "draft" }, { $set: { status: future ? "scheduled" : "sending", scheduledAt: future ? scheduledAt : undefined, recipientCount: eligible } }, { returnDocument: "after" }).lean();
  if (!updated) throw new ConflictError("Campaign was started by someone else");
  await enqueue("campaign.batch", { campaignId: String(id) }, { runAt: future ? scheduledAt : new Date(), dedupeKey: `campaign:${id}:start`, maxAttempts: 8 });
  await recordAudit({ actor: ctx.actor, entity: "campaigns", entityId: id, action: "update", before: c, after: updated, requestId: ctx.requestId });
  return updated;
}

export async function pauseCampaign(id) {
  const c = await Campaign.findOneAndUpdate({ _id: id, status: { $in: ["sending", "scheduled"] } }, { $set: { status: "paused" } }, { returnDocument: "after" }).lean();
  if (!c) throw new ConflictError("Only a sending or scheduled campaign can be paused");
  return c;
}
export async function resumeCampaign(id) {
  const c = await Campaign.findOneAndUpdate({ _id: id, status: "paused" }, { $set: { status: "sending" } }, { returnDocument: "after" }).lean();
  if (!c) throw new ConflictError("Campaign is not paused");
  await enqueue("campaign.batch", { campaignId: String(id) }, { dedupeKey: `campaign:${id}:resume:${c.cursorId ?? "start"}:${Date.now()}` });
  return c;
}

/** Sends a rendered preview to one address. Nothing is stored and no contact is touched. */
export async function sendTest(id, to) {
  const c = await getCampaign(id);
  const { transport, from, replyTo } = await getMailer();
  const vars = { firstName: "Alex", lastName: "Sample", fullName: "Alex Sample", email: to, city: "Mumbai", country: "India", customFields: {}, unsubscribeUrl: unsubscribeUrl("test"), tenantName: "" };
  const html = cleanHtml(render(c.bodyHtml, vars, { html: true, raw: ["unsubscribeUrl"] }));
  await transport.sendMail({ from, to, replyTo, subject: `[Test] ${render(c.subject, vars)}`, html, text: toText(html) });
  return { sent: true };
}

/** One batch of a campaign. Re-runnable: finished recipients are skipped, the next batch is queued with a dedupe key. */
export async function runBatch({ campaignId }) {
  const c = await Campaign.findById(campaignId).lean();
  if (!c || !["scheduled", "sending"].includes(c.status)) return; // paused, deleted or done
  if (c.status === "scheduled") await Campaign.updateOne({ _id: c._id }, { $set: { status: "sending", startedAt: new Date() } });
  const { filter } = await audience(c);
  const contacts = await Contact.find({ $and: [filter, ...(c.cursorId ? [{ _id: { $gt: c.cursorId } }] : [])] }).sort({ _id: 1 }).limit(BATCH);
  if (!contacts.length) {
    await Campaign.updateOne({ _id: c._id, status: "sending" }, { $set: { status: "sent", finishedAt: new Date() } });
    emit("campaign.sent", tid(), { campaignId: String(c._id) });
    return;
  }
  for (const contact of contacts) {
    // pause takes effect between recipients
    if ((await Campaign.findById(c._id).select("status").lean())?.status === "paused") return;
    await sendEmail({ contact, subject: c.subject, bodyHtml: c.bodyHtml, campaignId: c._id, templateId: c.templateId, kind: "campaign", marketing: true, sentBy: c.createdBy });
  }
  const last = contacts.at(-1)._id;
  await Campaign.updateOne({ _id: c._id }, { $set: { cursorId: last } });
  await enqueue("campaign.batch", { campaignId: String(c._id) }, { dedupeKey: `campaign:${c._id}:after:${last}`, maxAttempts: 8 });
}

registerHandler("campaign.batch", runBatch);
