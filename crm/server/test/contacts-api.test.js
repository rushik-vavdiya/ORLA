import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { OrlaCRM, OrlaError } from "../../packages/orla-crm-sdk/src/index.js";
import { bus } from "../src/utils/bus.js";

let server, root, crmA, crmB, ui, pubKey, readOnly;
const post = (path, body, headers = {}) => fetch(root + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

async function tenant(name, email) {
  const reg = await post("/api/crm/auth/register", { workspace: name, name: "Owner", email, password: "supersecret1" });
  const h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  const mk = async (body) => (await (await post("/api/crm/keys", body, h)).json()).key;
  return { h, mk };
}

before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const a = await tenant("Alpha", "o@alpha.io"), b = await tenant("Beta", "o@beta.io");
  ui = a.h;
  crmA = new OrlaCRM({ apiKey: await a.mk({ name: "a", scopes: ["contacts:*", "events:write", "tags:write"] }), baseUrl: root, maxRetries: 0 });
  crmB = new OrlaCRM({ apiKey: await b.mk({ name: "b", scopes: ["contacts:*"] }), baseUrl: root, maxRetries: 0 });
  readOnly = new OrlaCRM({ apiKey: await a.mk({ name: "ro", scopes: ["contacts:read"] }), baseUrl: root, maxRetries: 0 });
  pubKey = await a.mk({ name: "web", kind: "publishable", scopes: ["events:write", "contacts:upsert"], allowedOrigins: ["https://shop.example"] });
});
after(async () => { server.close(); await stopDb(); });

test("upsert is idempotent: same email twice = one contact, tags and custom fields merge", async () => {
  const seen = [];
  const on = (n, p) => seen.push(n);
  bus.on("*", on);
  const one = await crmA.contacts.upsert({ email: "Ravi@Example.com", firstName: "Ravi", tags: ["vip"], customFields: { plan: "pro" } });
  const two = await crmA.contacts.upsert({ email: "ravi@example.com", city: "Mumbai", tags: ["newsletter", "vip"], customFields: { seats: 3 } });
  bus.off("*", on);
  assert.equal(one.created, true);
  assert.equal(two.created, false);
  assert.equal(one.data.id, two.data.id);
  assert.equal(two.data.email, "ravi@example.com");
  assert.deepEqual([...two.data.tags].sort(), ["newsletter", "vip"]);
  assert.deepEqual(two.data.customFields, { plan: "pro", seats: 3 });
  assert.equal(two.data.firstName, "Ravi");
  assert.ok(seen.includes("contact.created") && seen.includes("contact.updated"));
});

test("externalId match wins and an email can be attached later", async () => {
  const a = await crmA.contacts.upsert({ externalId: "user_42", firstName: "Meera" });
  const b = await crmA.contacts.upsert({ externalId: "user_42", email: "meera@example.com" });
  assert.equal(a.data.id, b.data.id);
  assert.equal(b.data.email, "meera@example.com");
});

test("concurrent upserts of one email create exactly one contact", async () => {
  const rs = await Promise.all(Array.from({ length: 8 }, () => crmA.contacts.upsert({ email: "race@example.com", tags: ["x"] })));
  assert.equal(new Set(rs.map((r) => r.data.id)).size, 1);
  assert.equal(rs.filter((r) => r.created).length, 1);
});

test("validation: unknown keys, bad email, bad custom field key, missing identifier", async () => {
  for (const bad of [{ email: "nope" }, { email: "a@b.co", admin: true }, { email: "a@b.co", customFields: { "$where": "x" } }, { firstName: "NoId" }, { email: "a@b.co", leadScore: 500 }]) {
    await assert.rejects(() => crmA.contacts.upsert(bad), (e) => e instanceof OrlaError && e.status === 422 && e.code === "validation_failed");
  }
});

test("list: cursor pagination, filters, field selection, search and injection safety", async () => {
  for (let i = 0; i < 7; i++) await crmA.contacts.upsert({ email: `p${i}@list.io`, firstName: `Pat${i}`, tags: ["bulk"], lifecycleStage: i % 2 ? "customer" : "lead", city: "Pune" });
  const seen = [];
  let pages = 0, cursor;
  do {
    const r = await crmA.contacts.list({ tag: "bulk", limit: 3, cursor, fields: ["email"] });
    pages++; seen.push(...r.data); cursor = r.nextCursor;
    assert.ok(r.data.every((c) => Object.keys(c).sort().join() === "email,id"));
  } while (cursor);
  assert.equal(pages, 3);
  assert.equal(new Set(seen.map((c) => c.id)).size, 7);
  assert.equal((await crmA.contacts.list({ tag: "bulk", lifecycleStage: "customer" })).data.length, 3);
  assert.equal((await crmA.contacts.list({ q: "Pat3" })).data.length, 1);
  assert.equal((await crmA.contacts.list({ q: "p5@list" })).data.length, 1);
  const all = []; for await (const c of crmA.contacts.listAll({ limit: 4 })) all.push(c);
  assert.ok(all.length >= 10);
  // operator injection through the query string is rejected, never executed
  for (const qs of ["email[$ne]=x", "tag[$regex]=.*", "lifecycleStage=hacker", "fields=passwordHash", "limit=9999"]) {
    const r = await fetch(`${root}/api/crm/v1/contacts?${qs}`, { headers: { Authorization: `Bearer ${crmA.apiKey}` } });
    assert.equal(r.status, 422, qs);
  }
  assert.equal((await fetch(`${root}/api/crm/v1/contacts?cursor=garbage`, { headers: { Authorization: `Bearer ${crmA.apiKey}` } })).status, 400);
});

test("tenant B never sees tenant A contacts", async () => {
  const a = await crmA.contacts.upsert({ email: "secret@alpha.io" });
  assert.equal((await crmB.contacts.list({ email: "secret@alpha.io" })).data.length, 0);
  await assert.rejects(() => crmB.contacts.get(a.data.id), { status: 404 });
  await assert.rejects(() => crmB.contacts.delete(a.data.id), { status: 404 });
  await assert.rejects(() => crmB.contacts.update(a.data.id, { city: "X" }), { status: 404 });
  const same = await crmB.contacts.upsert({ email: "secret@alpha.io", firstName: "Bee" });
  assert.equal(same.created, true);
  assert.notEqual(same.data.id, a.data.id);
});

test("get, patch, delete; read-only key is refused writes", async () => {
  const c = (await crmA.contacts.upsert({ email: "crud@x.io", externalId: "e1" })).data;
  assert.equal((await crmA.contacts.get(c.id)).data.email, "crud@x.io");
  const p = await crmA.contacts.update(c.id, { lifecycleStage: "customer", externalId: null });
  assert.equal(p.data.lifecycleStage, "customer");
  assert.equal(p.data.externalId, undefined);
  await assert.rejects(() => readOnly.contacts.upsert({ email: "z@z.io" }), { status: 403 });
  await assert.rejects(() => readOnly.contacts.delete(c.id), { status: 403 });
  assert.equal(await crmA.contacts.delete(c.id), null);
  await assert.rejects(() => crmA.contacts.get(c.id), { status: 404 });
});

test("events: idempotent by key, creates the contact, appears on the timeline", async () => {
  const body = { type: "page.viewed", contact: { email: "ev@x.io" }, properties: { url: "/pricing" } };
  const first = await crmA.events.track(body, { idempotencyKey: "evt-key-0001" });
  const again = await crmA.events.track(body, { idempotencyKey: "evt-key-0001" });
  assert.equal(first.replayed, false);
  assert.equal(again.replayed, true);
  assert.equal(first.data.id, again.data.id);
  const c = (await crmA.contacts.list({ email: "ev@x.io" })).data[0];
  const tl = await (await fetch(`${root}/api/crm/contacts/${c.id}/timeline`, { headers: ui })).json();
  assert.equal(tl.data.filter((a) => a.title === "page.viewed").length, 1);
  assert.ok(tl.data.some((a) => a.title === "Contact created"));
  assert.ok(c.lastActivityAt);
  for (const bad of [{ type: "x y", contact: { email: "a@b.co" } }, { type: "ok", contact: {} }, { type: "ok", contact: { email: "a@b.co" }, properties: { "$bad": 1 } }, { type: "ok", contact: { email: "a@b.co" }, properties: { "a.b": 1 } }])
    await assert.rejects(() => crmA.events.track(bad), { status: 422 });
});

test("tags endpoint adds tags and emits tag_added", async () => {
  const names = [];
  const h = (e) => names.push(e.tag); bus.on("contact.tag_added", h);
  await crmA.contacts.upsert({ email: "tag@x.io" });
  const r = await crmA.tags.add({ email: "tag@x.io" }, ["hot", "mumbai"]);
  bus.off("contact.tag_added", h);
  assert.deepEqual([...r.data.tags].sort(), ["hot", "mumbai"]);
  assert.deepEqual(names.sort(), ["hot", "mumbai"]);
  await assert.rejects(() => crmA.tags.add({ email: "ghost@x.io" }, ["t"]), { status: 404 });
});

test("publishable key: events and upsert from an allowed origin only; no reads", async () => {
  const h = { Authorization: `Bearer ${pubKey}`, Origin: "https://shop.example" };
  const ok = await post("/api/crm/v1/events", { type: "form.submitted", contact: { email: "web@x.io" } }, h);
  assert.equal(ok.status, 202);
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://shop.example");
  assert.equal((await post("/api/crm/v1/contacts/upsert", { email: "web2@x.io" }, h)).status, 201);
  assert.equal((await fetch(`${root}/api/crm/v1/contacts`, { headers: h })).status, 403);
  assert.equal((await post("/api/crm/v1/events", { type: "t", contact: { email: "w@x.io" } }, { ...h, Origin: "https://evil.example" })).status, 403);
  const pre = await fetch(`${root}/api/crm/v1/events`, { method: "OPTIONS", headers: { Origin: "https://shop.example", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } });
  assert.equal(pre.status, 204);
});

test("merge duplicates moves timeline, unions tags, retires the duplicate", async () => {
  const p = (await crmA.contacts.upsert({ email: "main@m.io", tags: ["a"], firstName: "Main" })).data;
  const d = (await crmA.contacts.upsert({ email: "dupe@m.io", tags: ["b"], phone: "999", city: "Goa" })).data;
  await crmA.events.track({ type: "seen", contact: { email: "dupe@m.io" } });
  const r = await post("/api/crm/contacts/merge", { primaryId: p.id, duplicateId: d.id }, ui);
  assert.equal(r.status, 200);
  const merged = (await r.json()).data;
  assert.deepEqual([...merged.tags].sort(), ["a", "b"]);
  assert.equal(merged.phone, "999");
  await assert.rejects(() => crmA.contacts.get(d.id), { status: 404 });
  const tl = await (await fetch(`${root}/api/crm/contacts/${p.id}/timeline`, { headers: ui })).json();
  assert.ok(tl.data.some((a) => a.title === "seen"));
  assert.equal((await post("/api/crm/contacts/merge", { primaryId: p.id, duplicateId: p.id }, ui)).status, 422);
  // the released email can be used again as a brand-new contact
  assert.equal((await crmA.contacts.upsert({ email: "dupe@m.io" })).created, true);
});

test("UI contacts API: needs login, notes land on the timeline, companies CRUD", async () => {
  assert.equal((await fetch(`${root}/api/crm/contacts`)).status, 401);
  const c = await (await post("/api/crm/contacts", { email: "ui@x.io", firstName: "Uma" }, ui)).json();
  assert.equal(c.created, true);
  assert.equal((await post(`/api/crm/contacts/${c.data.id}/notes`, { body: "<script>alert(1)</script> call back" }, ui)).status, 201);
  const tl = await (await fetch(`${root}/api/crm/contacts/${c.data.id}/timeline`, { headers: ui })).json();
  assert.equal(tl.data[0].type, "note");
  const co = await post("/api/crm/companies", { name: "Acme Ltd", domain: "ACME.io" }, ui);
  assert.equal(co.status, 201);
  assert.equal((await co.json()).data.domain, "acme.io");
  assert.equal((await (await fetch(`${root}/api/crm/companies`, { headers: ui })).json()).data.length, 1);
});
