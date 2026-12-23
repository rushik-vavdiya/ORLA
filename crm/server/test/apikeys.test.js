import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { startDb, stopDb, oid } from "./helpers.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { apiKeyAuth } from "../src/middlewares/apiKeyAuth.middleware.js";
import { errorMiddleware } from "../src/middlewares/error.middleware.js";
import { requestId } from "../src/middlewares/requestId.middleware.js";
import { createKey, rotateKey, revokeKey, generateKey, KEY_RE, sha256 } from "../src/modules/apikeys/apiKey.service.js";
import { ApiKey, ApiRequestLog } from "../src/modules/apikeys/apiKey.model.js";
import { createKeySchema } from "../src/modules/apikeys/apiKey.validation.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { hasScope } from "../src/modules/apikeys/scopes.js";
import { ipAllowed } from "../src/modules/apikeys/ip.js";

const A = oid(), B = oid();
const user = (t) => ({ id: String(oid()), name: "Tester", role: "owner", tenantId: String(t) });
const make = (tenant, over = {}) => runWithTenant(tenant, () =>
  createKey(user(tenant), createKeySchema.parse({ name: "k", scopes: ["contacts:read"], ...over }), "req1"));

let server, base;
before(async () => {
  await startDb();
  const app = express();
  app.set("trust proxy", false);
  app.use(requestId, express.json());
  app.get("/contacts", apiKeyAuth("contacts:read"), async (req, res, next) => {
    try { res.json({ emails: (await Contact.find().lean()).map((c) => c.email) }); } catch (e) { next(e); }
  });
  app.post("/deals", apiKeyAuth("deals:write"), (req, res) => res.json({ ok: true }));
  app.get("/events", apiKeyAuth("events:write"), (req, res) => res.json({ ok: true }));
  app.use(errorMiddleware);
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}`;
  await runWithTenant(A, () => Contact.create({ email: "a@a.com" }));
  await runWithTenant(B, () => Contact.create({ email: "b@b.com" }));
});
after(async () => { server.close(); await stopDb(); });

const get = (path, key, headers = {}) =>
  fetch(base + path, { headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...headers } });

test("key format, hash-only storage, shown once", async () => {
  const { key, record } = await make(A);
  assert.match(key, /^orla_live_[a-f0-9]{8}_[A-Za-z0-9_-]{43}$/);
  assert.equal(record.keyHash, undefined);
  assert.equal(record.last4, key.slice(-4));
  const raw = await ApiKey.findById(record._id).select("+keyHash").setOptions({ skipTenant: true }).lean();
  assert.equal(raw.keyHash, sha256(key));
  assert.ok(!JSON.stringify(raw).includes(key.split("_")[3]), "secret is not stored");
  assert.match(generateKey({ kind: "publishable" }).full, /^orla_pub_/);
  assert.match(generateKey({ environment: "test" }).full, /^orla_test_/);
});

test("valid key authenticates (Bearer and X-API-Key) and tracks usage", async () => {
  const { key, record } = await make(A);
  assert.equal((await get("/contacts", key)).status, 200);
  const r = await fetch(base + "/contacts", { headers: { "X-API-Key": key } });
  assert.equal(r.status, 200);
  await new Promise((r) => setTimeout(r, 200));
  const k = await runWithTenant(A, () => ApiKey.findById(record._id).lean());
  assert.equal(k.usageCount, 2);
  assert.ok(k.lastUsedAt && k.lastUsedIp);
  assert.equal(await runWithTenant(A, () => ApiRequestLog.countDocuments({ keyId: record._id })), 2);
});

test("tenant A key sees only tenant A data, tenant B key only B", async () => {
  const a = await make(A), b = await make(B);
  assert.deepEqual((await (await get("/contacts", a.key)).json()).emails, ["a@a.com"]);
  assert.deepEqual((await (await get("/contacts", b.key)).json()).emails, ["b@b.com"]);
});

test("missing, malformed, unknown and tampered keys all get the same 401", async () => {
  const { key } = await make(A);
  const tampered = key.slice(0, -3) + (key.endsWith("aaa") ? "bbb" : "aaa");
  const unknown = generateKey().full;
  const bodies = [];
  for (const k of [null, "garbage", unknown, tampered]) {
    const r = await get("/contacts", k);
    assert.equal(r.status, 401);
    bodies.push(JSON.stringify((await r.json()).error.message));
  }
  assert.equal(new Set(bodies).size, 1);
});

test("revoked key returns 401", async () => {
  const { key, record } = await make(A);
  assert.equal((await get("/contacts", key)).status, 200);
  await runWithTenant(A, () => revokeKey(user(A), record._id));
  const r = await get("/contacts", key);
  assert.equal(r.status, 401);
  assert.equal((await r.json()).error.message, "Invalid or missing API key");
});

test("expired key returns 401", async () => {
  const { key, record } = await make(A);
  await ApiKey.updateOne({ _id: record._id }, { expiresAt: new Date(Date.now() - 1000) }).setOptions({ skipTenant: true });
  assert.equal((await get("/contacts", key)).status, 401);
});

test("wrong scope returns 403, wildcard scopes work", async () => {
  const ro = await make(A);
  const r = await fetch(base + "/deals", { method: "POST", headers: { Authorization: `Bearer ${ro.key}` } });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error.code, "forbidden");
  const wild = await make(A, { scopes: ["deals:*"] });
  assert.equal((await fetch(base + "/deals", { method: "POST", headers: { Authorization: `Bearer ${wild.key}` } })).status, 200);
  assert.ok(hasScope(["*"], "anything:x") && !hasScope(["deals:read"], "deals:write"));
});

test("IP allowlist: blocked IP gets 403, allowed IP and CIDR pass", async () => {
  const blocked = await make(A, { ipAllowlist: ["10.9.9.9"] });
  assert.equal((await get("/contacts", blocked.key)).status, 403);
  const allowed = await make(A, { ipAllowlist: ["127.0.0.0/8", "::1"] });
  assert.equal((await get("/contacts", allowed.key)).status, 200);
  assert.ok(ipAllowed(["10.0.0.0/24"], "10.0.0.77") && !ipAllowed(["10.0.0.0/24"], "10.0.1.1") && ipAllowed(["1.2.3.4"], "::ffff:1.2.3.4"));
});

test("secret keys are refused from browsers; publishable keys are origin-checked and scope-limited", async () => {
  const secret = await make(A);
  const r = await get("/contacts", secret.key, { Origin: "https://shop.example" });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error.code, "secret_key_in_browser");

  assert.throws(() => createKeySchema.parse({ name: "p", kind: "publishable", scopes: ["contacts:read"], allowedOrigins: ["https://shop.example"] }));
  assert.throws(() => createKeySchema.parse({ name: "p", kind: "publishable", scopes: ["events:write"] }), /allowed origin/);
  const pub = await make(A, { kind: "publishable", scopes: ["events:write"], allowedOrigins: ["https://shop.example/some/path"] });
  assert.match(pub.key, /^orla_pub_/);
  assert.equal((await get("/events", pub.key, { Origin: "https://shop.example" })).status, 200);
  assert.equal((await get("/events", pub.key, { Origin: "https://evil.example" })).status, 403);
  assert.equal((await get("/events", pub.key)).status, 403);
});

test("rotation: both keys work during grace, old stops after, grace 0 revokes now", async () => {
  const old = await make(A);
  const fresh = await runWithTenant(A, () => rotateKey(user(A), old.record._id, 60));
  assert.equal((await get("/contacts", old.key)).status, 200);
  assert.equal((await get("/contacts", fresh.key)).status, 200);
  await ApiKey.updateOne({ _id: old.record._id }, { expiresAt: new Date(Date.now() - 1) }).setOptions({ skipTenant: true });
  assert.equal((await get("/contacts", old.key)).status, 401);
  assert.equal((await get("/contacts", fresh.key)).status, 200);
  await assert.rejects(() => runWithTenant(A, () => rotateKey(user(A), old.record._id, 0)));
  const second = await make(A);
  await runWithTenant(A, () => rotateKey(user(A), second.record._id, 0));
  assert.equal((await get("/contacts", second.key)).status, 401);
});

test("per-key rate limit returns 429 without affecting other keys", async () => {
  const slow = await make(A, { rateLimitPerMin: 3 });
  const other = await make(A);
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await get("/contacts", slow.key)).status);
  assert.deepEqual(codes, [200, 200, 200, 429, 429]);
  assert.equal((await get("/contacts", other.key)).status, 200);
});

test("key from tenant A cannot be managed from tenant B", async () => {
  const a = await make(A);
  await assert.rejects(() => runWithTenant(B, () => revokeKey(user(B), a.record._id)), { status: 404 });
});

test("KEY_RE rejects wrong shapes", () => {
  assert.ok(!KEY_RE.test("orla_live_xyz_abc"));
  assert.ok(KEY_RE.test(generateKey().full));
});
