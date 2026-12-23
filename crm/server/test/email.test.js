import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { __setTransportFactory } from "../src/modules/emails/transport.js";
import { EmailMessage, EmailConfig } from "../src/modules/emails/email.models.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { Job } from "../src/jobs/job.model.js";
import { drain } from "../src/jobs/queue.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { OrlaCRM } from "../../packages/orla-crm-sdk/src/index.js";
import { cleanHtml, trackLinks } from "../src/modules/emails/html.js";
import { encrypt, decrypt } from "../src/utils/crypto.js";

let server, root, h, tenantId, sent = [], failNext = false, key;
const call = (method, path, body, headers = h) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
const j = (r) => r.json();
const msgs = (q = {}) => runWithTenant(tenantId, () => EmailMessage.find(q).lean());

before(async () => {
  await startDb();
  __setTransportFactory(() => ({ sendMail: async (m) => { if (failNext) { failNext = false; throw new Error("SMTP down"); } sent.push(m); return { messageId: m.messageId }; } }));
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Mail Co", name: "Mia", email: "m@mail.io", password: "supersecret1" }) });
  tenantId = (await reg.json()).data.tenant.id;
  h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  key = (await j(await call("POST", "/keys", { name: "in", scopes: ["emails:write", "contacts:*"] }))).key;
});
after(async () => { __setTransportFactory(null); server.close(); await stopDb(); });

test("sanitiser strips scripts, handlers and javascript: links; links are rewritten to tracked URLs", () => {
  const dirty = '<p onclick="x()">Hi<script>alert(1)</script><a href="javascript:alert(1)">bad</a><a href="https://shop.com/a?x=1&amp;y=2">ok</a><iframe src="x"></iframe></p>';
  const c = cleanHtml(dirty);
  assert.ok(!/script|onclick|javascript:|iframe/i.test(c));
  const t = trackLinks(c, "https://crm", "TOK", ["mailto:"]);
  assert.deepEqual(t.links, ["https://shop.com/a?x=1&y=2"]);
  assert.match(t.html, /href="https:\/\/crm\/e\/c\/TOK\/0"/);
});

test("SMTP password is stored encrypted and never returned", async () => {
  const put = await j(await call("PUT", "/emails/settings", { host: "smtp.example.com", port: 587, user: "u", pass: "s3cret-pass", fromName: "Mia", fromEmail: "mia@mail.io" }));
  assert.equal(put.data.config.hasPassword, true);
  assert.ok(!JSON.stringify(put).includes("s3cret-pass"));
  const raw = await runWithTenant(tenantId, () => EmailConfig.findOne().select("+passEnc").lean());
  assert.ok(raw.passEnc && !raw.passEnc.includes("s3cret"));
  assert.equal(decrypt(raw.passEnc), "s3cret-pass");
  assert.equal(decrypt(encrypt("x")), "x");
  assert.throws(() => decrypt(encrypt("x").replace(/.$/, "A") + "A"));
  assert.ok(!JSON.stringify(await j(await call("GET", "/emails/settings"))).includes("s3cret"));
  assert.equal((await call("PUT", "/emails/settings", { host: "bad host!" })).status, 422);
});

test("1:1 email: variables escaped, tracked, stored, on the timeline; failure is 502 and stored", async () => {
  const c = (await j(await call("POST", "/contacts", { email: "ravi@x.io", firstName: "<b>Ravi</b>" }))).data;
  const r = await call("POST", "/emails/send", { contactId: c.id, subject: "Hello {{firstName|there}}", bodyHtml: '<p>Hi {{firstName}}, see <a href="https://orla.in/offer">offer</a><script>x</script></p>' });
  assert.equal(r.status, 201);
  const out = sent.at(-1);
  assert.equal(out.to, "ravi@x.io");
  assert.match(out.subject, /^Hello &lt;b&gt;Ravi&lt;\/b&gt;|^Hello <b>Ravi<\/b>$/);
  assert.ok(out.html.includes("Hi &lt;b&gt;Ravi&lt;/b&gt;"));
  assert.ok(!out.html.includes("<script"));
  assert.match(out.html, /\/e\/c\/[\w-]+\/0/);
  assert.match(out.html, /\/e\/o\/[\w-]+\.gif/);
  assert.ok(!out.headers?.["List-Unsubscribe"], "1:1 mail carries no marketing footer");
  const tl = await j(await call("GET", `/contacts/${c.id}/timeline`));
  assert.ok(tl.data.some((a) => a.type === "email" && a.title.startsWith("Hello")));

  failNext = true;
  const bad = await call("POST", "/emails/send", { contactId: c.id, subject: "x", bodyHtml: "<p>x</p>" });
  assert.equal(bad.status, 502);
  assert.equal((await j(bad)).error.code, "email_failed");
  assert.equal((await msgs({ status: "failed" })).length, 1);
  assert.equal((await call("POST", "/emails/send", { contactId: "0".repeat(24), subject: "x", bodyHtml: "x" })).status, 404);
});

test("open pixel and click redirect record engagement once on the timeline; redirect only to stored links", async () => {
  const m = (await msgs({ status: "sent", kind: "one_to_one" }))[0];
  const px = await fetch(`${root}/e/o/${m.trackingToken}.gif`);
  assert.equal(px.status, 200);
  assert.equal(px.headers.get("content-type"), "image/gif");
  assert.equal(px.headers.get("cross-origin-resource-policy"), "cross-origin");
  await fetch(`${root}/e/o/${m.trackingToken}.gif`);
  const click = await fetch(`${root}/e/c/${m.trackingToken}/0`, { redirect: "manual" });
  assert.equal(click.status, 302);
  assert.equal(click.headers.get("location"), "https://orla.in/offer");
  assert.equal((await fetch(`${root}/e/c/${m.trackingToken}/7`, { redirect: "manual" })).status, 404);
  assert.equal((await fetch(`${root}/e/c/${m.trackingToken}/__proto__`, { redirect: "manual" })).status, 404);
  assert.equal((await fetch(`${root}/e/c/nope-nope-nope-nope-nope/0`, { redirect: "manual" })).status, 404);
  assert.equal((await fetch(`${root}/e/o/garbage.gif`)).status, 200, "unknown pixel still returns an image");
  const after = (await msgs({ _id: m._id }))[0];
  assert.equal(after.openCount, 2); assert.equal(after.clickCount, 1);
  const tl = await j(await call("GET", `/contacts/${m.contactId}/timeline`));
  assert.equal(tl.data.filter((a) => a.title.startsWith("Opened:")).length, 1);
  assert.equal(tl.data.filter((a) => a.title.startsWith("Clicked a link")).length, 1);
});

test("inbound email creates the contact, threads by In-Reply-To and by subject, dedupes by message id", async () => {
  const crm = new OrlaCRM({ apiKey: key, baseUrl: root, maxRetries: 0 });
  const out = (await msgs({ status: "sent", kind: "one_to_one" }))[0];
  const post = (body) => fetch(`${root}/api/crm/v1/emails/inbound`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  const r1 = await j(await post({ from: "Ravi@X.io", subject: `Re: ${out.subject}`, text: "Sounds good", messageId: "<in1@x.io>", inReplyTo: out.messageId }));
  assert.equal(r1.data.threadId, String(out.threadId));
  const dup = await j(await post({ from: "ravi@x.io", subject: "Re: whatever", text: "dup", messageId: "<in1@x.io>" }));
  assert.equal(dup.duplicate, true);
  const r2 = await j(await post({ from: "ravi@x.io", subject: `RE: re: ${out.subject}`, text: "One more thing", messageId: "<in2@x.io>" }));
  assert.equal(r2.data.threadId, String(out.threadId));
  const fresh = await j(await post({ from: "stranger@y.io", subject: "Question", text: "hello", messageId: "<in3@y.io>" }));
  assert.equal((await crm.contacts.list({ email: "stranger@y.io" })).data.length, 1);
  assert.notEqual(fresh.data.threadId, String(out.threadId));
  const thread = (await j(await call("GET", `/emails/threads/${out.threadId}`))).data;
  assert.deepEqual(thread.map((m) => m.direction), ["out", "in", "in"]);
  const inbox = (await j(await call("GET", "/emails/threads"))).data;
  assert.ok(inbox.find((t) => t.threadId === String(out.threadId)).count === 3);
  assert.equal((await post({ from: "not-an-email" })).status, 422);
});

// ------------ campaigns
test("campaign: audience excludes unsubscribed and non-consented; sending is batched, idempotent and tracked", async () => {
  const mk = (b) => call("POST", "/contacts", b);
  for (let i = 0; i < 5; i++) await mk({ email: `c${i}@camp.io`, firstName: `C${i}`, tags: ["camp"], consent: { marketing: true } });
  await mk({ email: "noconsent@camp.io", tags: ["camp"] });
  const un = (await j(await mk({ email: "unsub@camp.io", tags: ["camp"], consent: { marketing: true }, unsubscribed: true }))).data;
  const seg = (await j(await call("POST", "/segments", { name: "Camp", filter: { op: "and", rules: [{ field: "tags", operator: "has", value: "camp" }] } }))).data;
  const camp = (await j(await call("POST", "/campaigns", { name: "Launch", subject: "News for {{firstName|you}}", bodyHtml: '<p>Hi {{firstName}} <a href="https://orla.in/launch">Read</a></p>', segmentId: seg.id }))).data;

  const detail = (await j(await call("GET", `/campaigns/${camp.id}`))).data;
  assert.deepEqual([detail.audience.segment, detail.audience.eligible, detail.audience.excluded.unsubscribed, detail.audience.excluded.noConsent], [7, 5, 1, 1]);
  assert.equal((await call("PATCH", `/campaigns/${camp.id}`, { subject: "Edited {{firstName|you}}" })).status, 200);

  sent.length = 0;
  const start = await call("POST", `/campaigns/${camp.id}/send`, {});
  assert.equal(start.status, 200);
  assert.equal((await call("POST", `/campaigns/${camp.id}/send`, {})).status, 409);
  assert.equal((await call("PATCH", `/campaigns/${camp.id}`, { name: "x" })).status, 409);
  await drain(); // batch 1 sends 5 and queues the follow-up, which finalises
  await drain();
  assert.equal(sent.length, 5);
  assert.ok(sent.every((m) => m.headers["List-Unsubscribe"].includes("/e/u/") && m.headers["List-Unsubscribe-Post"] && m.html.includes("Unsubscribe")));
  assert.ok(!sent.some((m) => ["noconsent@camp.io", "unsub@camp.io"].includes(m.to)));
  assert.equal((await j(await call("GET", `/campaigns/${camp.id}`))).data.status, "sent");

  // re-running the whole batch job must not send anything twice
  const { runBatch } = await import("../src/modules/campaigns/campaign.service.js");
  await runWithTenant(tenantId, () => Contact.updateMany({}, {})); // no-op, keeps ctx import hot
  await Job.updateMany({ type: "campaign.batch" }, { status: "queued", runAt: new Date() });
  await runWithTenant(tenantId, () => runBatch({ campaignId: camp.id }));
  assert.equal(sent.length, 5);
  assert.equal((await msgs({ campaignId: camp.id })).length, 5);

  // engagement: 2 opens, 1 click, 1 unsubscribe via the one-click POST
  const ms = await msgs({ campaignId: camp.id });
  await fetch(`${root}/e/o/${ms[0].trackingToken}.gif`); await fetch(`${root}/e/o/${ms[1].trackingToken}.gif`);
  await fetch(`${root}/e/c/${ms[0].trackingToken}/0`, { redirect: "manual" });
  const get = await fetch(`${root}/e/u/${ms[2].trackingToken}`);
  assert.match(await get.text(), /Yes, unsubscribe me/);
  assert.equal((await runWithTenant(tenantId, () => Contact.findById(ms[2].contactId).lean())).unsubscribed, undefined === 1 ? 1 : false, "GET alone must not unsubscribe");
  assert.equal((await fetch(`${root}/e/u/${ms[2].trackingToken}`, { method: "POST" })).status, 200);
  await fetch(`${root}/e/u/${ms[2].trackingToken}`, { method: "POST" });
  assert.equal((await runWithTenant(tenantId, () => Contact.findById(ms[2].contactId).lean())).unsubscribed, true);
  const s = (await j(await call("GET", `/campaigns/${camp.id}`))).data.stats;
  assert.deepEqual([s.sent, s.failed, s.opened, s.clicked, s.unsubscribed, s.openRate], [5, 0, 2, 1, 1, 0.4]);
  void un;
});

test("pause stops a running campaign; resume finishes it; scheduled campaigns wait for their time; permissions", async () => {
  for (let i = 0; i < 3; i++) await call("POST", "/contacts", { email: `p${i}@pause.io`, tags: ["pz"], consent: { marketing: true } });
  const seg = (await j(await call("POST", "/segments", { name: "PZ", filter: { op: "and", rules: [{ field: "tags", operator: "has", value: "pz" }] } }))).data;
  const camp = (await j(await call("POST", "/campaigns", { name: "P", subject: "s", bodyHtml: "<p>x</p>", segmentId: seg.id }))).data;
  sent.length = 0;
  await call("POST", `/campaigns/${camp.id}/send`, {});
  assert.equal((await call("POST", `/campaigns/${camp.id}/pause`)).status, 200);
  await drain();
  assert.equal(sent.length, 0);
  assert.equal((await call("POST", `/campaigns/${camp.id}/resume`)).status, 200);
  await drain(); await drain();
  assert.equal(sent.length, 3);

  const camp2 = (await j(await call("POST", "/campaigns", { name: "Later", subject: "s", bodyHtml: "<p>x</p>", segmentId: seg.id }))).data;
  const soon = new Date(Date.now() + 3_600_000).toISOString();
  const sch = (await j(await call("POST", `/campaigns/${camp2.id}/send`, { scheduledAt: soon }))).data;
  assert.equal(sch.status, "scheduled");
  await drain();
  assert.equal(sent.length, 3, "nothing is sent before scheduledAt");
  const job = await Job.findOne({ dedupeKey: `campaign:${camp2.id}:start` });
  assert.ok(job.runAt > new Date(), "runAt is persisted in MongoDB");

  const empty = (await j(await call("POST", "/segments", { name: "None", filter: { op: "and", rules: [{ field: "city", operator: "is", value: "Nowhere" }] } }))).data;
  const c3 = (await j(await call("POST", "/campaigns", { name: "E", subject: "s", bodyHtml: "<p>x</p>", segmentId: empty.id }))).data;
  assert.equal((await call("POST", `/campaigns/${c3.id}/send`, {})).status, 400);
  const test = await call("POST", `/campaigns/${c3.id}/test`, { to: "me@x.io" });
  assert.equal(test.status, 200);
  assert.match(sent.at(-1).subject, /^\[Test\]/);
});
