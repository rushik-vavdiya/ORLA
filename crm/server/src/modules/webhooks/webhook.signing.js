import crypto from "node:crypto";

/**
 * Signature scheme (Stripe-style, replay-protected):
 *   X-Orla-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, `${t}.${rawBody}`)>
 * Receivers must verify the HMAC on the RAW body and reject a timestamp older than 5 minutes.
 */
export const sign = (secret, body, t = Math.floor(Date.now() / 1000)) => ({
  timestamp: t,
  signature: `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`,
});

export const newSecret = () => `whsec_${crypto.randomBytes(24).toString("base64url")}`;
