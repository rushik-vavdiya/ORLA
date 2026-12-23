import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { compileFilter, compileRule, fieldType, OPERATORS, FIELDS } from "../src/modules/segments/segment.query.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { render, variablesIn } from "../src/utils/template.js";

test("compiles AND/OR groups with operators per field type", () => {
  const f = compileFilter({ op: "and", rules: [
    { field: "lifecycleStage", operator: "is", value: "lead" },
    { field: "leadScore", operator: "gte", value: "70" },
    { field: "tags", operator: "has_any", value: ["hot", "vip"] },
    { op: "or", rules: [{ field: "city", operator: "is", value: "Mumbai" }, { field: "city", operator: "starts_with", value: "Pun" }] },
  ] });
  assert.deepEqual(f.$and[0], { lifecycleStage: "lead" });
  assert.deepEqual(f.$and[1], { leadScore: { $gte: 70 } });
  assert.deepEqual(f.$and[2], { tags: { $in: ["hot", "vip"] } });
  assert.equal(f.$and[3].$or.length, 2);
  assert.deepEqual(f.$and[3].$or[1].city.$regex, "^Pun");
});

test("date operators: not_within_last_days matches never-contacted and old", () => {
  const c = compileRule({ field: "lastActivityAt", operator: "not_within_last_days", value: 14 });
  assert.equal(c.$or.length, 2);
  assert.ok(Math.abs(c.$or[0].lastActivityAt.$lt - (Date.now() - 14 * 86400000)) < 5000);
  assert.deepEqual(compileRule({ field: "tags", operator: "is_empty" }).$or[1], { tags: { $size: 0 } });
});

test("regex input is escaped, so it cannot be a regex bomb or operator", () => {
  const c = compileRule({ field: "email", operator: "contains", value: ".*(a+)+$" });
  assert.equal(c.email.$regex, "\\.\\*\\(a\\+\\)\\+\\$");
});

test("every field/operator combination is covered and invalid ones are rejected", () => {
  for (const [field, type] of Object.entries(FIELDS)) assert.ok(OPERATORS[type], field);
  assert.equal(fieldType("customFields.plan"), "custom");
  assert.equal(fieldType("customFields.$where"), null);
  const bad = [
    { field: "passwordHash", operator: "is", value: "x" },
    { field: "email", operator: "gt", value: "x" },
    { field: "leadScore", operator: "gt", value: "abc" },
    { field: "lifecycleStage", operator: "is", value: "hacker" },
    { field: "email", operator: "is", value: { $ne: null } },
    { field: "email", operator: "is", value: ["a"] },
    { field: "customFields.$where", operator: "is", value: "1" },
    { field: "tags", operator: "has", value: { $gt: "" } },
    { field: "ownerId", operator: "is", value: "not-an-id" },
    { field: "createdAt", operator: "between", value: ["2020-01-01"] },
    { field: "email", operator: "is" },
  ];
  for (const r of bad) assert.throws(() => compileFilter({ op: "and", rules: [r] }), /Invalid segment filter/, JSON.stringify(r));
  assert.throws(() => compileFilter({ op: "$where", rules: [] }));
  assert.throws(() => compileFilter({ op: "and", rules: "x" }));
  let deep = { op: "and", rules: [{ field: "city", operator: "is", value: "x" }] };
  for (let i = 0; i < 6; i++) deep = { op: "and", rules: [deep] };
  assert.throws(() => compileFilter(deep), /nested too deeply/);
  assert.throws(() => compileFilter({ op: "or", rules: Array.from({ length: 60 }, () => ({ field: "city", operator: "is", value: "x" })) }), /too many rules/);
});

test("template engine escapes HTML in values and supports fallbacks", () => {
  const vars = { firstName: "<img src=x onerror=alert(1)>", customFields: { plan: "pro" }, unsubscribeUrl: 'https://x/u/1"onclick="x' };
  assert.equal(render("Hi {{firstName}}!", vars, { html: true }), "Hi &lt;img src=x onerror=alert(1)&gt;!");
  assert.equal(render("Hi {{ lastName | friend }}", vars), "Hi friend");
  assert.equal(render("{{customFields.plan}}", vars), "pro");
  assert.equal(render("{{__proto__.x}}{{constructor}}", vars), "");
  assert.ok(!render('<a href="{{unsubscribeUrl}}">', vars, { html: true, raw: ["unsubscribeUrl"] }).includes('"onclick'));
  assert.deepEqual(variablesIn("{{a}} {{b|x}} {{a}}"), ["a", "b"]);
});

// ---- API
let server, root, h, ids = {};
const call = (method, path, body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
const j = async (r) => r.json();
before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Seg Co", name: "Sam", email: "s@seg.io", password: "supersecret1" }) });
  h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  const mk = async (b) => (await j(await call("POST", "/contacts", b))).data;
  ids.a = (await mk({ email: "a@x.io", firstName: "A", city: "Mumbai", lifecycleStage: "lead", leadScore: 80, tags: ["hot"] })).id;
  ids.b = (await mk({ email: "b@x.io", firstName: "B", city: "Pune", lifecycleStage: "lead", leadScore: 20, tags: ["cold"] })).id;
  ids.c = (await mk({ email: "c@x.io", firstName: "C", city: "Mumbai", lifecycleStage: "customer", leadScore: 90, customFields: { plan: "pro" } })).id;
});
after(async () => { server.close(); await stopDb(); });

test("preview gives a live count and sample; invalid filters are 400, not 500", async () => {
  const p = await j(await call("POST", "/segments/preview", { filter: { op: "and", rules: [{ field: "city", operator: "is", value: "Mumbai" }, { field: "lifecycleStage", operator: "is", value: "lead" }] } }));
  assert.equal(p.data.count, 1);
  assert.equal(p.data.sample[0].email, "a@x.io");
  const orR = await j(await call("POST", "/segments/preview", { filter: { op: "or", rules: [{ field: "city", operator: "is", value: "Pune" }, { field: "customFields.plan", operator: "is", value: "pro" }] } }));
  assert.equal(orR.data.count, 2);
  assert.equal((await call("POST", "/segments/preview", { filter: { op: "and", rules: [{ field: "email", operator: "is", value: { $ne: 1 } }] } })).status, 400);
  assert.equal((await call("POST", "/segments/preview", { filter: { op: "and", rules: [], extra: 1 } })).status, 422);
});

test("dynamic segment stores a cached count and lists members; static list add/remove", async () => {
  const seg = (await j(await call("POST", "/segments", { name: "Hot Mumbai", filter: { op: "and", rules: [{ field: "leadScore", operator: "gt", value: 50 }, { field: "city", operator: "is", value: "Mumbai" }] } }))).data;
  assert.equal(seg.cachedCount, 2);
  const m = await j(await call("GET", `/segments/${seg.id}/members`));
  assert.deepEqual(m.data.map((x) => x.email).sort(), ["a@x.io", "c@x.io"]);
  const list = (await j(await call("POST", "/segments", { name: "VIPs", kind: "static" }))).data;
  const add = await j(await call("POST", `/segments/${list.id}/members`, { contactIds: [ids.a, ids.a, ids.b, "0".repeat(24)] }));
  assert.equal(add.data.count, 2);
  assert.equal((await j(await call("POST", `/segments/${list.id}/members`, { contactIds: [ids.a] }))).data.count, 2);
  assert.equal((await j(await call("DELETE", `/segments/${list.id}/members`, { contactIds: [ids.b] }))).data.count, 1);
  assert.equal((await call("POST", `/segments/${seg.id}/members`, { contactIds: [ids.a] })).status, 400);
  assert.equal((await call("POST", "/segments", { name: "bad dynamic" })).status, 422);
  const cat = (await j(await call("GET", "/segments/catalogue"))).data;
  assert.ok(cat.fields.find((f) => f.field === "leadScore").operators.includes("between"));
});
