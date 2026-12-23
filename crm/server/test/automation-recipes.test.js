import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { Job } from "../src/jobs/job.model.js";
import { drain } from "../src/jobs/queue.js";
import { Automation } from "../src/modules/automations/automation.models.js";
import { PRESETS } from "../src/modules/automations/presets.js";
import { __setTransportFactory } from "../src/modules/emails/transport.js";
import { runWithTenant } from "../src/utils/tenantContext.js";

let server, root, h, tid, key, sent = [];
const j = (r) => r.json();
const call = (method, path, body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
const v1 = (method, path, body) => fetch(`${root}/api/crm/v1${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
const settle = async () => { await new Promise((r) => setTimeout(r, 150)); for (let i = 0; i < 8; i++) if (!(await drain())) break; };
const install = async (presetKey) => { const r = await call("POST", `/automations/presets/${presetKey}`); assert.equal(r.status, 201, presetKey); const a = (await j(r)).data; await call("PATCH", `/automations/${a.id}`, { active: true }); return a; };
const reset = () => runWithTenant(tid, async () => { sent = []; await Automation.deleteMany({}); await Job.deleteMany({ status: "queued" }); });

before(async () => {
  await startDb();
  __setTransportFactory(() => ({ sendMail: async (m) => { sent.push(m); return {}; } }));
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Recipe Co", name: "Rita Owner", email: "r@recipe.io", password: "supersecret1" }) });
  tid = (await reg.json()).data.tenant.id;
  h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  key = (await j(await call("POST", "/keys", { name: "shop", scopes: ["contacts:upsert", "orders:write", "tickets:write", "tags:write"] }))).key;
});
after(async () => { __setTransportFactory(null); server.close(); await stopDb(); });

test("every ready-made recipe installs (so each one passes the same validation as a hand-built automation)", async () => {
  await reset();
  const keys = Object.keys(PRESETS);
  assert.ok(keys.length >= 15);
  for (const k of keys) assert.equal((await call("POST", `/automations/presets/${k}`)).status, 201, k);
  const list = (await j(await call("GET", "/automations/presets"))).data;
  assert.equal(list.length, keys.length);
});

test("order confirmation reaches the customer even without marketing consent, with the order number filled in", async () => {
  await reset(); await install("order_confirmation");
  assert.equal((await v1("POST", "/orders", { externalId: "A-1001", status: "placed", total: 2499, contact: { email: "cust@shop.io", firstName: "Cy" }, items: [{ name: "Shirt", qty: 1, price: 2499 }] })).status, 201);
  await settle();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "cust@shop.io");
  assert.match(sent[0].subject, /A-1001/);
  assert.match(sent[0].html, /Hi Cy/);
  assert.match(sent[0].html, /2499/);
  assert.doesNotMatch(sent[0].html, /\{\{/, "no unfilled placeholders");
});

test("order shipped sends once when the status becomes shipped, not on every later update", async () => {
  await reset(); await install("order_shipped");
  const body = (status) => ({ externalId: "A-2002", status, total: 100, contact: { email: "ship@shop.io" }, items: [{ name: "Cup", qty: 1, price: 100 }] });
  await v1("POST", "/orders", body("paid")); await settle();
  assert.equal(sent.length, 0);
  await v1("POST", "/orders", body("shipped")); await settle();
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /on its way/);
  await v1("POST", "/orders", body("shipped")); await settle();
  assert.equal(sent.length, 1, "a repeat of the same status does not email again");
});

test("support acknowledgement uses the ticket number", async () => {
  await reset(); await install("ticket_received");
  const r = await v1("POST", "/tickets", { subject: "Help", description: "Where is it", contact: { email: "help@shop.io", firstName: "Hal" } });
  assert.equal(r.status, 201);
  await settle();
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /#\d+/);
});

test("marketing recipes respect consent, transactional ones do not", async () => {
  await reset(); await install("newsletter_welcome");
  await v1("POST", "/contacts/upsert", { email: "no.consent@shop.io" });
  await v1("POST", "/contacts/upsert", { email: "yes.consent@shop.io", consent: { marketing: true } });
  for (const email of ["no.consent@shop.io", "yes.consent@shop.io"]) assert.equal((await v1("POST", "/tags", { contact: { email }, tags: ["newsletter"] })).status, 200);
  await settle();
  assert.deepEqual(sent.map((m) => m.to), ["yes.consent@shop.io"]);
});
