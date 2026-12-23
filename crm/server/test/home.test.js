import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";

let server, root, A, B;
const reg = async (w, e) => { const r = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: w, name: "Own " + w, email: e, password: "supersecret1" }) }); return { h: { Cookie: r.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl } }; };
const call = (t, method, path, body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...t.h }, body: body === undefined ? undefined : JSON.stringify(body) });

before(async () => { await startDb(); await new Promise((r) => (server = app.listen(0, r))); root = `http://127.0.0.1:${server.address().port}`; A = await reg("Home Co", "o@home.io"); B = await reg("Other Home", "o@otherhome.io"); });
after(async () => { server.close(); await stopDb(); });

test("home: a new workspace gets a setup checklist with live done flags and nothing needing attention", async () => {
  const d = (await (await call(A, "GET", "/home")).json()).data;
  assert.equal(d.setup.length, 8);
  assert.equal(d.setupDone, d.setup.filter((s) => s.done).length);
  assert.equal(d.setup.find((s) => s.key === "contacts").done, false);
  assert.equal(d.setup.find((s) => s.key === "email").done, false, "capture mode is not 'ready to send'");
  assert.deepEqual(d.attention, []);
});

test("home: checklist and attention list react to real data", async () => {
  await call(A, "POST", "/contacts", { email: "buyer@x.io", firstName: "Bea", lastName: "Buyer" });
  await call(A, "POST", "/keys", { name: "k", scopes: ["contacts:upsert"] });
  const d = (await (await call(A, "GET", "/home")).json()).data;
  assert.equal(d.setup.find((s) => s.key === "connect").done, false, "needs a key AND an order");
  assert.equal(d.counts.tickets, 0);
});

test("duplicates: same phone is found, other workspaces never see it, a lone contact is not a duplicate", async () => {
  for (const e of ["a@dup.io", "b@dup.io"]) await call(A, "POST", "/contacts", { email: e, firstName: "Dee", lastName: "Dup", phone: "+91 98765 00000" });
  await call(A, "POST", "/contacts", { email: "solo@dup.io", firstName: "Solo", lastName: "One", phone: "+91 90000 11111" });
  const mine = (await (await call(A, "GET", "/home/duplicates")).json()).data;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].reason, "Same phone number");
  assert.deepEqual(mine[0].contacts.map((c) => c.email).sort(), ["a@dup.io", "b@dup.io"]);
  assert.deepEqual((await (await call(B, "GET", "/home/duplicates")).json()).data, []);
});

test("home endpoints need a login", async () => {
  assert.equal((await fetch(`${root}/api/crm/home`)).status, 401);
  assert.equal((await fetch(`${root}/api/crm/home/duplicates`)).status, 401);
});
