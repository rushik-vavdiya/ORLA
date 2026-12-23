import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";

let server, base;
before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}/api/crm`;
});
after(async () => { server.close(); await stopDb(); });

const json = (body, headers = {}) => ({ method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

test("register, create a key via the UI API, call the public API with it, then revoke", async () => {
  const reg = await fetch(`${base}/auth/register`, json({ workspace: "Acme", name: "Ana", email: "ana@acme.io", password: "supersecret1" }));
  assert.equal(reg.status, 201);
  const cookie = reg.headers.get("set-cookie").split(";")[0];
  assert.match(reg.headers.get("set-cookie"), /HttpOnly/i);
  const ui = { Cookie: cookie, Origin: env.clientUrl };

  const created = await fetch(`${base}/keys`, json({ name: "backend", scopes: ["contacts:read"] }, ui));
  assert.equal(created.status, 201);
  const { key, data } = await created.json();
  assert.match(key, /^orla_live_/);

  const list = await (await fetch(`${base}/keys`, { headers: ui })).json();
  assert.equal(list.data.length, 1);
  assert.ok(!JSON.stringify(list).includes(key), "list never contains the key");
  assert.equal(list.data[0].keyHash, undefined);

  const me = await fetch(`${base}/v1/me`, { headers: { Authorization: `Bearer ${key}` } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).data.tenant.name, "Acme");

  assert.equal((await fetch(`${base}/keys/${data._id}/revoke`, json({}, ui))).status, 200);
  assert.equal((await fetch(`${base}/v1/me`, { headers: { Authorization: `Bearer ${key}` } })).status, 401);
});

test("cookie writes from a foreign origin are blocked (CSRF), anonymous gets 401", async () => {
  const reg = await fetch(`${base}/auth/register`, json({ workspace: "Beta", name: "Bo", email: "bo@beta.io", password: "supersecret1" }));
  const cookie = reg.headers.get("set-cookie").split(";")[0];
  const evil = await fetch(`${base}/keys`, json({ name: "x", scopes: ["contacts:read"] }, { Cookie: cookie, Origin: "https://evil.example" }));
  assert.equal(evil.status, 403);
  assert.equal((await fetch(`${base}/keys`)).status, 401);
  const bad = await fetch(`${base}/keys`, json({ name: "", scopes: ["nope"] }, { Cookie: cookie, Origin: env.clientUrl }));
  assert.equal(bad.status, 422);
  assert.equal((await bad.json()).error.code, "validation_failed");
});

test("login works and wrong password is 401", async () => {
  assert.equal((await fetch(`${base}/auth/login`, json({ email: "ana@acme.io", password: "supersecret1" }))).status, 200);
  assert.equal((await fetch(`${base}/auth/login`, json({ email: "ana@acme.io", password: "wrongpass99" }))).status, 401);
});
