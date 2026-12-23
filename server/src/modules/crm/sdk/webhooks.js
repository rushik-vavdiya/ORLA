/**
 * Verifies an ORLA CRM webhook (Node only: uses node:crypto).
 *   import { verifyWebhook } from "orla-crm-sdk/webhooks";
 *   const event = verifyWebhook(rawBody, req.headers["x-orla-signature"], process.env.ORLA_WEBHOOK_SECRET);
 * Pass the RAW request body (string or Buffer), not re-serialised JSON.
 * Rejects bad signatures and timestamps outside the tolerance (replay protection).
 */
import crypto from "node:crypto";

export class WebhookVerificationError extends Error {
  constructor(message) { super(message); this.name = "WebhookVerificationError"; }
}

export function verifyWebhook(rawBody, signatureHeader, secret, { toleranceSeconds = 300, now = Date.now() } = {}) {
  if (!signatureHeader || !secret) throw new WebhookVerificationError("Missing signature or secret");
  const parts = Object.fromEntries(String(signatureHeader).split(",").map((p) => p.trim().split("=")));
  const t = Number(parts.t);
  if (!Number.isFinite(t) || !parts.v1) throw new WebhookVerificationError("Malformed signature header");
  if (Math.abs(now / 1000 - t) > toleranceSeconds) throw new WebhookVerificationError("Timestamp outside tolerance (possible replay)");
  const body = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody);
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest();
  const given = Buffer.from(parts.v1, "hex");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) throw new WebhookVerificationError("Signature mismatch");
  return JSON.parse(body);
}
