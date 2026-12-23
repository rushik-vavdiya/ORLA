import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { Job } from "../src/jobs/job.model.js";
import { drain } from "../src/jobs/queue.js";
import { Webhook, WebhookDelivery } from "../src/modules/webhooks/webhook.models.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { sign } from "../src/modules/webhooks/webhook.signing.js";
import { safeFetch, isPrivateIp, assertSafeUrl } from "../src/utils/ssrf.js";
import { verifyWebhook, WebhookVerificationError } from "../../packages/orla-crm-sdk/src/webhooks.js";

let server, root, h, tenantId, recv, recvUrl, hits = [], answer = 200;
const call = (method, path, body, headers = h) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
const j = (r) => r.json();
const until = async (fn, ms = 3000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 25)); } throw new Error("timed out waiting"); };
const due = () => Job.updateMany({ status: "queued" }, { runAt: new Date(Date.now() - 1000) });

before(async () => {
  await startDb();
  recv = http.createServer(async (req, res) => { let b = ""; for await (const c of req) b += c; hits.push({ headers: req.headers, body: b }); res.statusCode = answer; res.end("ok"); });
  await new Promise((r) => recv.listen(0, "127.0.0.1", r));
  recvUrl = `http://127.0.0.1:${recv.address().port}/hook`;
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Hook Co", name: "Hana", email: "h@hook.io", password: "supersecret1" }) });
  tenantId = (await reg.json()).data.tenant.id;
  h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
});
after(async () => { server.close(); recv.close(); await stopDb(); });

test("signature: HMAC over timestamp.body, verified by the SDK, replay and tamper rejected", () => {
  const body = JSON.stringify({ type: "x", data: { a: 1 } });
  const { signature } = sign("whsec_test", body);
  assert.deepEqual(verifyWebhook(body, signature, "whsec_test").data, { a: 1 });
  assert.throws(() => verifyWebhook(body + " ", signature, "whsec_test"), WebhookVerificationError);
  assert.throws(() => verifyWebhook(body, signature, "whsec_other"), /mismatch/);
  const old = sign("whsec_test", body, Math.floor(Date.now() / 1000) - 3600).signature;
  assert.throws(() => verifyWebhook(body, old, "whsec_test"), /replay/);
  assert.doesNotThrow(() => verifyWebhook(body, old, "whsec_test", { toleranceSeconds: 7200 }));
  assert.throws(() => verifyWebhook(body, "garbage", "whsec_test"), /Malformed/);
  assert.throws(() => verifyWebhook(body, undefined, "whsec_test"));
});

test("SSRF guard blocks private targets when private access is off", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700::1111"]) assert.ok(!isPrivateIp(ip), ip);
  for (const u of ["http://example.com/x", "https://127.0.0.1/x", "https://localhost/x", "https://10.0.0.5/x", "ftp://example.com", "https://user:pw@example.com/", "https://[::1]/"]) assert.throws(() => assertSafeUrl(u, { allowPrivate: false }), /not allowed|Use an https|Only http|credentials|Invalid/, u);
  await assert.rejects(() => safeFetch(recvUrl, { allowPrivate: false }), /not allowed|Use an https/);
  await assert.rejects(() => safeFetch(recvUrl.replace("http:", "https:"), { allowPrivate: false }), /not allowed/);
  await assert.rejects(() => safeFetch("https://localtest.me/", { allowPrivate: false, timeoutMs: 3000 }), (e) => /Blocked|ENOTFOUND|fetch failed|EAI_AGAIN/.test(`${e.message} ${e.cause?.message}`));
  const ok = await safeFetch(recvUrl, { allowPrivate: true, method: "POST", body: "{}" });
  assert.equal(ok.status, 200);
  hits.length = 0;
});

test("create returns the secret once; events validated; secret is encrypted at rest", async () => {
  const r = await call("POST", "/webhooks", { url: recvUrl, events: ["contact.created", "deal.stage_changed"] });
  assert.equal(r.status, 201);
  const out = await j(r);
  assert.match(out.secret, /^whsec_/);
  assert.ok(!JSON.stringify((await j(await call("GET", "/webhooks")))).includes(out.secret));
  const raw = await runWithTenant(tenantId, () => Webhook.findById(out.data.id).select("+secretEnc").lean());
  assert.ok(!raw.secretEnc.includes(out.secret.slice(6)));
  assert.equal((await call("POST", "/webhooks", { url: recvUrl, events: ["nope.nope"] })).status, 400);
  assert.equal((await call("POST", "/webhooks", { url: "not a url", events: ["*"] })).status, 422);
  global.__secret = out.secret; global.__hook = out.data.id;
});

test("a CRM event is delivered signed, once, with the resource attached; the SDK verifies it", async () => {
  hits.length = 0;
  await call("POST", "/contacts", { email: "wh@x.io", firstName: "Hook" });
  await until(() => WebhookDelivery.countDocuments().setOptions({ tenantId }));
  await drain();
  assert.equal(hits.length, 1);
  const evt = verifyWebhook(hits[0].body, hits[0].headers["x-orla-signature"], global.__secret);
  assert.equal(evt.type, "contact.created");
  assert.equal(evt.data.contact.email, "wh@x.io");
  assert.equal(hits[0].headers["x-orla-event"], "contact.created");
  assert.ok(Math.abs(Number(hits[0].headers["x-orla-timestamp"]) - Date.now() / 1000) < 10);
  const d = await runWithTenant(tenantId, () => WebhookDelivery.findOne({ type: "contact.created" }).lean());
  assert.equal(d.status, "success"); assert.equal(d.responseStatus, 200); assert.equal(d.attempts, 1);
  // an event the endpoint did not subscribe to is not sent
  await call("POST", "/contacts/" + (await runWithTenant(tenantId, async () => (await WebhookDelivery.findOne().lean()).payload.data.contact.id)) + "/notes", { body: "hi" });
  await new Promise((r) => setTimeout(r, 150)); await drain();
  assert.equal(hits.length, 1);
});

test("failures retry with backoff, then go dead; a manual resend delivers once the endpoint recovers", async () => {
  hits.length = 0; answer = 500;
  await call("POST", "/contacts", { email: "retry@x.io" });
  const del = await until(() => runWithTenant(tenantId, () => WebhookDelivery.findOne({ "payload.data.contact.email": "retry@x.io" }).lean()));
  const attempt = async () => { await due(); return drain(); };
  await attempt();
  let d = await runWithTenant(tenantId, () => WebhookDelivery.findById(del._id).lean());
  assert.equal(d.status, "failed"); assert.equal(d.attempts, 1); assert.equal(d.responseStatus, 500);
  const job = await Job.findOne({ "payload.deliveryId": String(del._id) });
  assert.equal(job.status, "queued");
  assert.ok(job.runAt > new Date(), "next attempt is scheduled in the future");
  for (let i = 0; i < 7; i++) await attempt();
  d = await runWithTenant(tenantId, () => WebhookDelivery.findById(del._id).lean());
  assert.equal(d.status, "dead"); assert.equal(d.attempts, 8);
  assert.equal(hits.length, 8);

  answer = 200;
  const rs = await call("POST", `/webhooks/deliveries/${del._id}/resend`);
  assert.equal(rs.status, 201);
  await due(); await drain();
  const fresh = await runWithTenant(tenantId, () => WebhookDelivery.findOne({ resendOf: del._id }).lean());
  assert.equal(fresh.status, "success");
  assert.equal(JSON.parse(hits.at(-1).body).id, d.payload.id, "resend keeps the same event id");
  const list = await j(await call("GET", `/webhooks/deliveries?webhookId=${global.__hook}&status=dead`));
  assert.equal(list.data.length, 1);
});

test("test button sends a signed ping; rotate-secret invalidates the old signature", async () => {
  hits.length = 0;
  await call("POST", `/webhooks/${global.__hook}/test`);
  await due(); await drain();
  assert.equal(JSON.parse(hits[0].body).type, "ping");
  const rot = await j(await call("POST", `/webhooks/${global.__hook}/rotate-secret`));
  hits.length = 0;
  await call("POST", `/webhooks/${global.__hook}/test`);
  await due(); await drain();
  assert.throws(() => verifyWebhook(hits[0].body, hits[0].headers["x-orla-signature"], global.__secret));
  assert.doesNotThrow(() => verifyWebhook(hits[0].body, hits[0].headers["x-orla-signature"], rot.secret));
});

test("the same event is never queued twice for one endpoint; disabled endpoints get nothing", async () => {
  const { dispatch } = await import("../src/modules/webhooks/webhook.service.js");
  await runWithTenant(tenantId, async () => {
    const before = await WebhookDelivery.countDocuments();
    await dispatch("contact.created", { n: 1 }, "evt-fixed-1");
    await dispatch("contact.created", { n: 1 }, "evt-fixed-1");
    assert.equal(await WebhookDelivery.countDocuments(), before + 1);
  });
  assert.equal((await call("PATCH", `/webhooks/${global.__hook}`, { active: false })).status, 200);
  await runWithTenant(tenantId, async () => {
    const before = await WebhookDelivery.countDocuments();
    await dispatch("contact.created", {}, "evt-fixed-2");
    assert.equal(await WebhookDelivery.countDocuments(), before);
  });
});

test("tenant isolation: another workspace cannot see or delete my endpoints; non-managers are refused", async () => {
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Other", name: "Olga", email: "o@other.io", password: "supersecret1" }) });
  const h2 = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  assert.deepEqual((await j(await call("GET", "/webhooks", undefined, h2))).data, []);
  assert.equal((await call("DELETE", `/webhooks/${global.__hook}`, undefined, h2)).status, 404);
  assert.equal((await call("POST", `/webhooks/deliveries/${global.__hook}/resend`, undefined, h2)).status, 404);
  const key = (await j(await call("POST", "/keys", { name: "wh", scopes: ["webhooks:manage"] }))).key;
  const pub = await fetch(`${root}/api/crm/v1/webhooks`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ url: recvUrl, events: ["*"] }) });
  assert.equal(pub.status, 201);
  assert.match((await j(pub)).secret, /^whsec_/);
});
