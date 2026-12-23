#!/usr/bin/env node
/**
 * One-off history import: Orla's MongoDB (read only)  ->  ORLA CRM (public API, with idempotency keys).
 *
 *   ORLA_MONGODB_URI=... CRM_API_KEY=... CRM_BASE_URL=http://localhost:5100 node backfill-orla.js            (dry run, the default)
 *   ORLA_MONGODB_URI=... CRM_API_KEY=... CRM_BASE_URL=...                    node backfill-orla.js --apply
 *
 * Options:  --apply            really send (without it nothing is sent)
 *           --only users,orders,newsletter,contacts     (default: all four)
 *           --since 2025-01-01  only records created or updated since then
 *           --limit 500         at most N per collection (good for a first trial)
 *           --concurrency 4     parallel requests (default 4)
 *
 * Safety:
 *  - Orla's database is only ever READ: the script talks to it through a wrapper that exposes find() and
 *    countDocuments() and nothing else, and projects away passwords, tokens and OTP fields.
 *  - The URI comes only from ORLA_MONGODB_URI. Use a database user with the `read` role.
 *  - Every request carries a deterministic Idempotency-Key, and the CRM matches contacts by email and
 *    orders by id, so you can stop and re-run at any time without creating duplicates.
 *  - Customers are NOT marked as marketing-consented. Newsletter signups are (they opted in).
 */
import { MongoClient } from "mongodb";
import { OrlaCRM } from "orla-crm-sdk";
import { mapUser, mapOrder, names } from "./orla.mapping.js";

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const apply = flag("apply");
const only = new Set((opt("only", "users,orders,newsletter,contacts")).split(","));
const since = opt("since") ? new Date(opt("since")) : null;
const limit = opt("limit") ? Number(opt("limit")) : 0;
const concurrency = Math.max(1, Math.min(16, Number(opt("concurrency", 4))));
const die = (m) => { console.error(`\nError: ${m}`); process.exit(1); };

if (!process.env.ORLA_MONGODB_URI) die("Set ORLA_MONGODB_URI (a read-only connection string to Orla's database).");
if (apply && (!process.env.CRM_API_KEY)) die("Set CRM_API_KEY to send data (omit --apply for a dry run).");
if (since && Number.isNaN(since.getTime())) die("--since must be a date like 2025-01-01");

const client = new MongoClient(process.env.ORLA_MONGODB_URI, { readPreference: "secondaryPreferred", appName: "orla-crm-backfill", serverSelectionTimeoutMS: 8000 });
await client.connect().catch((e) => die(`Cannot reach Orla's database: ${e.message}`));
const db = client.db();

/** Read-only view of a collection: find and count, nothing that writes. */
const readOnly = (name) => { const c = db.collection(name); return { find: (q, o) => c.find(q, o), countDocuments: (q) => c.countDocuments(q) }; };
const SECRET = { password: 0, passwordResetOtp: 0, passwordResetExpires: 0, googleId: 0, refreshTokens: 0, tokens: 0 };

const crm = apply ? new OrlaCRM({ apiKey: process.env.CRM_API_KEY, baseUrl: process.env.CRM_BASE_URL ?? "http://localhost:5100", timeoutMs: 15_000, maxRetries: 3 }) : null;
if (crm) { const me = await crm.me().catch((e) => die(`The CRM rejected the key: ${e.message}`)); console.log(`Connected to CRM workspace "${(me.data ?? me).tenant?.name ?? "?"}"`); }

const stats = {};
const bump = (kind, k, n = 1) => { stats[kind] ??= { read: 0, sent: 0, skipped: {}, failed: 0 }; if (k === "skipped") return; stats[kind][k] += n; };
const skip = (kind, why) => { stats[kind] ??= { read: 0, sent: 0, skipped: {}, failed: 0 }; stats[kind].skipped[why] = (stats[kind].skipped[why] ?? 0) + 1; };
const samples = {};
const errors = [];

/** Runs `send` for every job with bounded parallelism; dry run only counts and keeps a sample. */
async function pump(kind, jobs) {
  const it = jobs[Symbol.asyncIterator]();
  const worker = async () => {
    for (;;) {
      const { value, done } = await it.next();
      if (done) return;
      samples[kind] ??= value.payload;
      if (!apply) { bump(kind, "sent"); continue; }
      try { await value.send(); bump(kind, "sent"); } catch (e) { bump(kind, "failed"); if (errors.length < 20) errors.push(`${kind} ${value.ref}: ${e.message}`); }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
}
const dateFilter = since ? { $or: [{ createdAt: { $gte: since } }, { updatedAt: { $gte: since } }] } : {};
const cursor = (coll, q, extra = {}) => { let c = readOnly(coll).find({ ...dateFilter, ...q }, { projection: SECRET, ...extra }).sort({ _id: 1 }); if (limit) c = c.limit(limit); return c; };
const stamp = (d) => new Date(d.updatedAt ?? d.createdAt ?? 0).getTime();

async function* users() {
  for await (const u of cursor("users", { role: "customer" })) {
    bump("users", "read");
    if (!u.email) { skip("users", "no email"); continue; }
    if (u.status === "blocked") { skip("users", "blocked account"); continue; }
    const payload = mapUser(u);
    yield { payload, ref: u.email, send: () => crm.contacts.upsert(payload, { idempotencyKey: `orla:user:${u._id}:${stamp(u)}` }) };
  }
}

async function* orders() {
  const cache = new Map();
  for await (const o of cursor("orders", {})) {
    bump("orders", "read");
    const uid = String(o.user);
    if (!cache.has(uid)) cache.set(uid, await readOnly("users").find({ _id: o.user }, { projection: { name: 1, email: 1, phone: 1, isEmailVerified: 1 } }).next());
    const user = cache.get(uid);
    if (!user?.email) { skip("orders", "customer missing or without email"); continue; }
    if (!o.items?.length) { skip("orders", "no items"); continue; }
    const payload = mapOrder(o, user);
    yield { payload, ref: o.orderNumber, send: () => crm.orders.upsert(payload, { idempotencyKey: `orla:order:${o._id}:${payload.status}:${stamp(o)}` }) };
    if (cache.size > 5000) cache.clear();
  }
}

async function* newsletter() {
  const seen = new Set();
  for await (const n of cursor("newsletters", {})) {
    bump("newsletter", "read");
    const email = n.email?.trim().toLowerCase();
    if (!email) { skip("newsletter", "no email"); continue; }
    if (seen.has(email)) { skip("newsletter", "duplicate email"); continue; }
    seen.add(email);
    const payload = { email, source: "newsletter", tags: ["newsletter"], consent: { marketing: true } };
    yield { payload, ref: email, send: () => crm.contacts.upsert(payload, { idempotencyKey: `orla:newsletter:${n._id}` }) };
  }
}

/** Unanswered contact-form messages become open tickets; answered ones are history and are skipped. */
async function* contacts() {
  for await (const c of cursor("contacts", { repliedAt: null })) {
    bump("contacts", "read");
    if (!c.email || !c.message) { skip("contacts", "no email or message"); continue; }
    const payload = { subject: (c.about ? `${c.about}: ` : "") + String(c.message).slice(0, 80), description: String(c.message), contact: { email: c.email, ...names(c.name), ...(c.whatsappNumber && { phone: c.whatsappNumber }) }, channel: "contact-form", externalId: String(c._id) };
    yield { payload, ref: c.email, send: () => crm.tickets.create(payload, { idempotencyKey: `orla:contact:${c._id}` }) };
  }
}

console.log(`\n${apply ? "APPLY" : "DRY RUN (nothing is sent)"}  since=${since?.toISOString().slice(0, 10) ?? "the beginning"}  limit=${limit || "none"}  concurrency=${concurrency}`);
// Users first so orders find their contact already there; the CRM would create it anyway.
const plan = [["users", users], ["newsletter", newsletter], ["orders", orders], ["contacts", contacts]].filter(([k]) => only.has(k));
const t0 = Date.now();
for (const [kind, gen] of plan) { process.stdout.write(`  ${kind}... `); await pump(kind, gen()); const s = stats[kind]; console.log(`${s.read} read, ${s.sent} ${apply ? "sent" : "would be sent"}${s.failed ? `, ${s.failed} FAILED` : ""}`); }

console.log("\nSummary");
for (const [kind, s] of Object.entries(stats)) {
  const skipped = Object.entries(s.skipped).map(([w, n]) => `${n} ${w}`).join(", ");
  console.log(`  ${kind.padEnd(11)} read ${String(s.read).padStart(6)}   ${apply ? "sent" : "to send"} ${String(s.sent).padStart(6)}   failed ${s.failed}${skipped ? `   skipped: ${skipped}` : ""}`);
}
for (const [kind, p] of Object.entries(samples)) console.log(`\nSample ${kind} payload:\n${JSON.stringify(p, null, 2)}`);
if (errors.length) console.log(`\nFirst errors:\n  ${errors.join("\n  ")}`);
console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(1)}s. ${apply ? "Re-running is safe: nothing will be duplicated." : "Run again with --apply to send."}`);
await client.close();
process.exitCode = errors.length ? 2 : 0; // no process.exit(): lets open sockets close cleanly (Windows asserts otherwise)
