import crypto from "node:crypto";
import { env } from "../config/env.js";

const key = () => crypto.createHash("sha256").update(env.secretsKey).digest();

/** AES-256-GCM. Output: iv.tag.ciphertext (base64url). Used for stored SMTP passwords. */
export function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
export function decrypt(blob) {
  const [iv, tag, enc] = blob.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}

/** Short HMAC for signed links. */
export const sign = (data) => crypto.createHmac("sha256", key()).update(data).digest("base64url").slice(0, 32);
