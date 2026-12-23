import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { startOrlaFixture } from "./fixture.js";
import { mapOrder, mapUser } from "../orla.mapping.js";

const run = promisify(execFile);
const script = fileURLToPath(new URL("../backfill-orla.js", import.meta.url));
const exec = (env, ...args) => run(process.execPath, [script, ...args], { env: { ...process.env, ...env } }).catch((e) => ({ stdout: e.stdout, stderr: e.stderr, code: e.code }));

test("mapping: paise become rupees, statuses translate, refunds and cancelled lines are handled", () => {
  const user = { _id: "u1", name: "Ann Lee", email: "a@x.io" };
  const base = { _id: "o1", orderNumber: "MH-9", items: [{ product: "p1", sku: "S", productName: "Shirt", name: "M", pricePaise: 250050, quantity: 2 }], subtotalPaise: 500100, shippingFeePaise: 5000, totalPaise: 505100, createdAt: new Date("2026-01-02") };
  const m = mapOrder({ ...base, orderStatus: "confirmed", paymentStatus: "paid" }, user);
  assert.deepEqual([m.status, m.total, m.items[0].price, m.items[0].name, m.contact.firstName, m.contact.lastName], ["paid", 5051, 2500.5, "Shirt - M", "Ann", "Lee"]);
  assert.equal(mapOrder({ ...base, orderStatus: "pending", paymentStatus: "pending" }, user).status, "placed");
  const ret = mapOrder({ ...base, orderStatus: "returned", paymentStatus: "refunded" }, user);
  assert.deepEqual([ret.status, ret.refundedAmount], ["refunded", 5051]);
  assert.equal(mapOrder({ ...base, items: [{ ...base.items[0], sellerStatus: "cancelled" }], orderStatus: "delivered" }, user).items.length, 0);
  assert.equal("lifecycleStage" in mapUser({ _id: "u", name: "Solo", email: "s@x.io", isEmailVerified: true }), false, "a user sync must never overwrite the lifecycle stage");
  assert.equal(JSON.stringify(mapUser({ _id: "u", email: "s@x.io", password: "secret", googleId: "g" })).includes("secret"), false, "no secrets pass through the mapping");
});

test("dry run reads Orla, reports what it would send, skips bad rows, sends nothing and writes nothing", async () => {
  const orla = await startOrlaFixture();
  let requests = 0;
  const crm = http.createServer((req, res) => { requests++; res.end("{}"); });
  await new Promise((r) => crm.listen(0, "127.0.0.1", r));
  const before = await orla.counts();
  try {
    const r = await exec({ ORLA_MONGODB_URI: orla.uri, CRM_BASE_URL: `http://127.0.0.1:${crm.address().port}` });
    assert.equal(r.code, undefined, r.stderr);
    assert.match(r.stdout, /DRY RUN \(nothing is sent\)/);
    const line = (k) => r.stdout.split("\n").find((l) => l.trim().startsWith(k) && l.includes("read") && l.includes("to send"));
    assert.match(line("users"), /read\s+5\s+to send\s+3.*1 blocked account, 1 no email/);
    assert.match(line("orders"), /read\s+6\s+to send\s+4.*1 customer missing or without email, 1 no items/);
    assert.match(line("newsletter"), /read\s+3\s+to send\s+2.*1 duplicate email/);
    assert.match(line("contacts"), /read\s+1\s+to send\s+1/);
    assert.ok(!r.stdout.includes("$2a$hash") && !r.stdout.includes("123456"), "secrets never reach the output");
    assert.match(r.stdout, /Sample orders payload/);
    assert.equal(requests, 0, "a dry run never calls the CRM");
    assert.deepEqual(await orla.counts(), before, "Orla's data is untouched");
    const lim = await exec({ ORLA_MONGODB_URI: orla.uri }, "--only", "orders", "--limit", "2");
    assert.match(lim.stdout, /orders\s+read\s+2/); assert.ok(!/users\s+read/.test(lim.stdout));
    assert.equal((await exec({})).code, 1, "refuses to run without a database URI");
    assert.equal((await exec({ ORLA_MONGODB_URI: orla.uri }, "--apply")).code, 1, "refuses to send without a key");
  } finally { crm.close(); await orla.stop(); }
});

test("apply sends with stable idempotency keys: a second run repeats the exact same keys", async () => {
  const orla = await startOrlaFixture();
  const seen = [];
  const crm = http.createServer(async (req, res) => {
    let b = ""; for await (const c of req) b += c;
    seen.push({ path: req.url, key: req.headers["idempotency-key"], auth: req.headers.authorization, body: b && JSON.parse(b) });
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(req.url.endsWith("/me") ? { data: { tenant: { name: "Test" } } } : { data: {} }));
  });
  await new Promise((r) => crm.listen(0, "127.0.0.1", r));
  const env = { ORLA_MONGODB_URI: orla.uri, CRM_API_KEY: "orla_live_abcd1234_" + "k".repeat(43), CRM_BASE_URL: `http://127.0.0.1:${crm.address().port}` };
  try {
    const first = await exec(env, "--apply");
    assert.equal(first.code, undefined, first.stderr + first.stdout);
    const writes = seen.filter((s) => s.key);
    assert.equal(writes.length, 3 + 2 + 4 + 1);
    assert.ok(writes.every((w) => w.auth === `Bearer ${env.CRM_API_KEY}`));
    assert.deepEqual(new Set(writes.map((w) => w.key)).size, writes.length, "every key is unique");
    const newsletter = writes.find((w) => w.path.endsWith("/contacts/upsert") && w.body.source === "newsletter");
    assert.deepEqual([newsletter.body.consent, newsletter.body.email], [{ marketing: true }, "news@example.test"]);
    const ann = writes.find((w) => w.path.endsWith("/contacts/upsert") && w.body.email === "ann@example.test");
    assert.equal(ann.body.consent, undefined, "customers are never marked consented");
    const keys1 = writes.map((w) => w.key).sort();
    seen.length = 0;
    await exec(env, "--apply");
    assert.deepEqual(seen.filter((s) => s.key).map((w) => w.key).sort(), keys1, "same keys on a re-run, so the CRM replays instead of duplicating");
  } finally { crm.close(); await orla.stop(); }
});
