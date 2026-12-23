import crypto from "node:crypto";
import { ApiKey } from "./apiKey.model.js";
import { recordAudit } from "../audit/audit.service.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

export const KEY_RE = /^orla_(live|test|pub)_([a-f0-9]{8})_([A-Za-z0-9_-]{43})$/;

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

/** Constant-time compare of two hex SHA-256 digests (always equal length). */
export function hashesEqual(aHex, bHex) {
  const a = Buffer.from(aHex, "hex");
  const b = Buffer.from(bHex, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** @returns {{ full:string, prefix:string, last4:string, hash:string }} format orla_live_<prefix8>_<secret> */
export function generateKey({ kind = "secret", environment = "live" } = {}) {
  const tag = kind === "publishable" ? "pub" : environment;
  const prefix = crypto.randomBytes(4).toString("hex");
  const secret = crypto.randomBytes(32).toString("base64url");
  const full = `orla_${tag}_${prefix}_${secret}`;
  return { full, prefix: `orla_${tag}_${prefix}`, last4: full.slice(-4), hash: sha256(full) };
}

/** Never exposes the hash. */
const publicView = (k) => {
  const o = k.toObject ? k.toObject() : { ...k };
  delete o.keyHash;
  o.id = String(o._id); // the rest of the API names resources by `id`
  return o;
};
const actorOf = (u) => ({ id: String(u.id), name: u.name, kind: "user" });

/**
 * Creates a key. The full key is returned ONCE here and cannot be recovered later.
 * @returns {{ key:string, record:object }}
 */
export async function createKey(user, input, requestId) {
  const g = generateKey(input);
  const doc = await ApiKey.create({
    name: input.name, kind: input.kind, environment: input.kind === "publishable" ? "live" : input.environment,
    scopes: input.scopes, ipAllowlist: input.ipAllowlist, allowedOrigins: input.allowedOrigins,
    expiresAt: input.expiresAt, rateLimitPerMin: input.rateLimitPerMin,
    prefix: g.prefix, keyHash: g.hash, last4: g.last4, createdBy: user.id,
  });
  await recordAudit({ actor: actorOf(user), entity: "api_key", entityId: doc._id, action: "key", after: { event: "created", name: doc.name, prefix: doc.prefix, scopes: doc.scopes }, requestId });
  return { key: g.full, record: publicView(doc) };
}

export async function listKeys() {
  return (await ApiKey.find().sort({ createdAt: -1 }).lean()).map(publicView);
}

export async function revokeKey(user, id, requestId) {
  const k = await ApiKey.findOneAndUpdate({ _id: id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } }, { returnDocument: "after" });
  if (!k) throw new NotFoundError("Key not found or already revoked");
  await recordAudit({ actor: actorOf(user), entity: "api_key", entityId: k._id, action: "key", after: { event: "revoked", prefix: k.prefix }, requestId });
  return publicView(k);
}

/**
 * Issues a replacement with the same settings. The old key keeps working for graceMinutes, then expires.
 * @returns {{ key:string, record:object, oldExpiresAt:Date }}
 */
export async function rotateKey(user, id, graceMinutes = 60 * 24, requestId) {
  const old = await ApiKey.findOne({ _id: id, revokedAt: { $exists: false } });
  if (!old) throw new NotFoundError("Key not found or revoked");
  if (old.rotatedToId) throw new BadRequestError("Key was already rotated");
  const fresh = await createKey(user, {
    name: old.name, kind: old.kind, environment: old.environment, scopes: old.scopes,
    ipAllowlist: old.ipAllowlist, allowedOrigins: old.allowedOrigins, expiresAt: old.expiresAt, rateLimitPerMin: old.rateLimitPerMin,
  }, requestId);
  const graceEnd = new Date(Date.now() + graceMinutes * 60000);
  old.expiresAt = old.expiresAt && old.expiresAt < graceEnd ? old.expiresAt : graceEnd;
  old.rotatedToId = fresh.record._id;
  if (graceMinutes === 0) old.revokedAt = new Date();
  await old.save();
  await recordAudit({ actor: actorOf(user), entity: "api_key", entityId: old._id, action: "key", after: { event: "rotated", prefix: old.prefix, graceMinutes }, requestId });
  return { ...fresh, oldExpiresAt: old.expiresAt };
}
