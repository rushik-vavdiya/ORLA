import crypto from "node:crypto";
import { Webhook, WebhookDelivery } from "./webhook.models.js";
import { sign, newSecret } from "./webhook.signing.js";
import { WEBHOOK_EVENTS } from "./webhook.events.js";
import { assertSafeUrl, safeFetch } from "../../utils/ssrf.js";
import { encrypt, decrypt } from "../../utils/crypto.js";
import { enqueue, registerHandler } from "../../jobs/queue.js";
import { recordAudit } from "../audit/audit.service.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { NotFoundError, BadRequestError } from "../../utils/errors.js";
import { logger } from "../../config/logger.js";

const MAX_ATTEMPTS = 8;
const DISABLE_AFTER = 20; // consecutive dead deliveries

const view = (w) => { const { _id, tenantId, secretEnc, ...rest } = w; return { id: String(_id), ...rest }; }; // eslint-disable-line no-unused-vars

const validateEvents = (events) => {
  const bad = events.filter((e) => e !== "*" && !WEBHOOK_EVENTS.includes(e));
  if (bad.length) throw new BadRequestError(`Unknown event type: ${bad.join(", ")}`);
};

/** Creates an endpoint. The signing secret is returned once. */
export async function createWebhook(input, ctx) {
  assertSafeUrl(input.url);
  validateEvents(input.events);
  const secret = newSecret();
  const w = await Webhook.create({ ...input, secretEnc: encrypt(secret), secretLast4: secret.slice(-4), createdBy: ctx.actor.kind === "user" ? ctx.actor.id : undefined });
  await recordAudit({ actor: ctx.actor, entity: "webhooks", entityId: w._id, action: "create", after: { url: w.url, events: w.events }, requestId: ctx.requestId });
  return { webhook: view(w.toObject()), secret };
}

export async function updateWebhook(id, patch, ctx) {
  if (patch.url) assertSafeUrl(patch.url);
  if (patch.events) validateEvents(patch.events);
  const set = { ...patch, ...(patch.active === true && { consecutiveFailures: 0 }), ...(patch.active === true && { disabledReason: null }) };
  const w = await Webhook.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: "after" }).lean();
  if (!w) throw new NotFoundError("Webhook not found");
  await recordAudit({ actor: ctx.actor, entity: "webhooks", entityId: id, action: "update", after: patch, requestId: ctx.requestId });
  return view(w);
}

export async function rotateSecret(id, ctx) {
  const secret = newSecret();
  const w = await Webhook.findOneAndUpdate({ _id: id }, { $set: { secretEnc: encrypt(secret), secretLast4: secret.slice(-4) } }, { returnDocument: "after" }).lean();
  if (!w) throw new NotFoundError("Webhook not found");
  await recordAudit({ actor: ctx.actor, entity: "webhooks", entityId: id, action: "key", after: { event: "webhook_secret_rotated" }, requestId: ctx.requestId });
  return { webhook: view(w), secret };
}

export async function deleteWebhook(id, ctx) {
  const w = await Webhook.findOneAndDelete({ _id: id }).lean();
  if (!w) throw new NotFoundError("Webhook not found");
  await recordAudit({ actor: ctx.actor, entity: "webhooks", entityId: id, action: "delete", before: { url: w.url }, requestId: ctx.requestId });
}

export const listWebhooks = async () => (await Webhook.find().sort({ createdAt: -1 }).lean()).map(view);

/**
 * Queues one delivery per matching active endpoint. Idempotent per (endpoint, eventId):
 * the same event can never be queued twice for the same endpoint.
 */
export async function dispatch(type, data, eventId = crypto.randomUUID()) {
  const hooks = await Webhook.find({ active: true, events: { $in: [type, "*"] } }).select("_id").lean();
  for (const h of hooks) {
    try {
      const d = await WebhookDelivery.create({ webhookId: h._id, eventId, type, payload: { id: `evt_${eventId}`, type, createdAt: new Date().toISOString(), data } });
      await enqueue("webhook.deliver", { deliveryId: String(d._id) }, { dedupeKey: `wh:${d._id}`, maxAttempts: MAX_ATTEMPTS });
    } catch (e) {
      if (e.code !== 11000) throw e; // duplicate event for this endpoint: already queued
    }
  }
  return hooks.length;
}

/** Job handler: one HTTP attempt. Throwing makes the queue retry with exponential backoff. */
export async function deliver({ deliveryId }, job) {
  const d = await WebhookDelivery.findById(deliveryId);
  if (!d || d.status === "success") return;
  const hook = await Webhook.findById(d.webhookId).select("+secretEnc");
  if (!hook) { await WebhookDelivery.updateOne({ _id: d._id }, { $set: { status: "dead", error: "Endpoint deleted" } }); return; }
  if (!hook.active) { await WebhookDelivery.updateOne({ _id: d._id }, { $set: { status: "dead", error: "Endpoint disabled" } }); return; }

  const body = JSON.stringify(d.payload);
  const { signature, timestamp } = sign(decrypt(hook.secretEnc), body);
  const started = Date.now();
  let status, text, error;
  try {
    const res = await safeFetch(hook.url, {
      method: "POST", body,
      headers: { "Content-Type": "application/json", "User-Agent": "OrlaCRM-Webhooks/1", "X-Orla-Signature": signature, "X-Orla-Timestamp": String(timestamp), "X-Orla-Event": d.type, "X-Orla-Delivery": String(d._id) },
    });
    status = res.status;
    text = (await res.text().catch(() => "")).slice(0, 500);
    if (status < 200 || status >= 300) error = `Endpoint answered ${status}`;
  } catch (err) {
    error = err.name === "TimeoutError" ? "Timed out after 10s" : String(err.cause?.message ?? err.message).slice(0, 200);
  }
  const ok = !error;
  const last = !ok && job.attempts >= job.maxAttempts;
  await WebhookDelivery.updateOne({ _id: d._id }, { $set: { status: ok ? "success" : last ? "dead" : "failed", responseStatus: status, responseBody: text, error, durationMs: Date.now() - started, lastAttemptAt: new Date() }, $inc: { attempts: 1 } });
  if (ok) await Webhook.updateOne({ _id: hook._id }, { $set: { consecutiveFailures: 0 } });
  else if (last) {
    const w = await Webhook.findOneAndUpdate({ _id: hook._id }, { $inc: { consecutiveFailures: 1 } }, { returnDocument: "after" });
    if (w.consecutiveFailures >= DISABLE_AFTER) { await Webhook.updateOne({ _id: hook._id }, { $set: { active: false, disabledReason: `Disabled after ${DISABLE_AFTER} failed deliveries in a row` } }); logger.warn({ webhookId: String(hook._id) }, "webhook auto-disabled"); }
  }
  if (!ok) throw new Error(error);
}

/** Manual resend: a fresh delivery with the same payload (shown as "resend" in the log). */
export async function resend(deliveryId) {
  const d = await WebhookDelivery.findById(deliveryId).lean();
  if (!d) throw new NotFoundError("Delivery not found");
  const n = await WebhookDelivery.create({ webhookId: d.webhookId, eventId: d.eventId, type: d.type, payload: d.payload, resendOf: d._id, original: false });
  await enqueue("webhook.deliver", { deliveryId: String(n._id) }, { dedupeKey: `wh:${n._id}`, maxAttempts: MAX_ATTEMPTS });
  return n.toObject();
}

/** Sends a signed `ping` event to one endpoint (the "Send test event" button). */
export async function sendTest(id) {
  const hook = await Webhook.findById(id).lean();
  if (!hook) throw new NotFoundError("Webhook not found");
  const eventId = crypto.randomUUID();
  const d = await WebhookDelivery.create({ webhookId: hook._id, eventId, type: "ping", payload: { id: `evt_${eventId}`, type: "ping", createdAt: new Date().toISOString(), data: { message: "Test event from ORLA CRM" } } });
  await enqueue("webhook.deliver", { deliveryId: String(d._id) }, { dedupeKey: `wh:${d._id}`, maxAttempts: MAX_ATTEMPTS });
  return d.toObject();
}

export const deliveries = ({ webhookId, status, limit = 25, cursor }) =>
  paginate(WebhookDelivery, { filter: { ...(webhookId && { webhookId }), ...(status && { status }) }, limit, cursor });

registerHandler("webhook.deliver", deliver);
export const tenant = currentTenantId;
