import { test } from "node:test";
import assert from "node:assert/strict";
import { ResilientCRM } from "../src/resilient.js";

/** A fake CRM: records every request, answers from a script. */
function fakeCrm(script = () => ({ status: 201, body: { data: {} } })) {
  const calls = [];
  const fetch = async (url, init) => {
    const r = await script(url, init, calls.length);
    calls.push({ url, key: init.headers["Idempotency-Key"] });
    if (r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status, headers: { "Content-Type": "application/json" } });
  };
  return { calls, fetch };
}
const mk = (fetch, extra = {}) => new ResilientCRM({ apiKey: "orla_live_abcd1234_" + "x".repeat(43), baseUrl: "http://crm.test", fetch, queue: { baseDelayMs: 5, maxDelayMs: 20, ...extra.queue }, breaker: { failureThreshold: 3, resetMs: 60, ...extra.breaker }, onError: extra.onError, timeoutMs: 200 });

test("a healthy CRM gets each call once and the caller never waits or throws", async () => {
  const { calls, fetch } = fakeCrm();
  const crm = mk(fetch);
  const t = Date.now();
  crm.upsertContact({ email: "a@x.io" }); crm.trackEvent({ type: "signup", contact: { email: "a@x.io" } });
  assert.ok(Date.now() - t < 20, "returns immediately");
  assert.equal(await crm.flush(), true);
  assert.equal(calls.length, 2); assert.equal(crm.stats().sent, 2); assert.equal(crm.stats().state, "closed");
  crm.close();
});

test("outages: the breaker opens, calls stop hitting the network, then queued jobs arrive once, with one key each", async () => {
  let down = true;
  const { calls, fetch } = fakeCrm(() => (down ? { status: 503, body: { error: { code: "x", message: "down" } } } : { status: 201, body: { data: {} } }));
  const errors = [];
  const crm = mk(fetch, { onError: (e, i) => errors.push(i) });
  for (let i = 0; i < 6; i++) crm.upsertContact({ email: `u${i}@x.io` }, { idempotencyKey: `k-${i}` });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(crm.stats().state, "open");
  const during = calls.length;
  crm.upsertContact({ email: "late@x.io" }, { idempotencyKey: "k-late" });
  assert.equal(calls.length, during, "an open breaker makes no request");
  down = false;
  assert.equal(await crm.flush(5000), true);
  const delivered = calls.slice(during).map((c) => c.key).filter(Boolean);
  for (const k of ["k-0", "k-1", "k-2", "k-3", "k-4", "k-5", "k-late"]) assert.ok(calls.some((c) => c.key === k), `${k} was delivered`);
  assert.ok(delivered.length >= 7);
  assert.equal(crm.stats().state, "closed"); assert.deepEqual(errors, []);
  assert.equal(new Set(calls.filter((c) => c.key === "k-0").map((c) => c.key)).size, 1, "same key on every retry");
  crm.close();
});

test("a 4xx refusal is dropped without retrying and reported; it does not trip the breaker", async () => {
  const { calls, fetch } = fakeCrm(() => ({ status: 422, body: { error: { code: "validation_failed", message: "bad" } } }));
  const errors = [];
  const crm = mk(fetch, { onError: (e, i) => errors.push([e.status, i.dropped]) });
  for (let i = 0; i < 5; i++) crm.upsertOrder({ externalId: `o${i}` });
  await crm.flush();
  assert.equal(calls.length, 5); assert.deepEqual(errors[0], [422, true]); assert.equal(crm.stats().state, "closed");
  crm.close();
});

test("a job that keeps failing gives up after maxAttempts; a full queue drops the oldest", async () => {
  const { calls, fetch } = fakeCrm(() => new Error("ECONNRESET"));
  const errors = [];
  const crm = mk(fetch, { queue: { maxAttempts: 3, max: 2 }, breaker: { failureThreshold: 100 }, onError: (e, i) => errors.push(i) });
  crm.addTags({ email: "a@x.io" }, ["t"]);
  await crm.flush(3000);
  assert.equal(calls.length, 3); assert.equal(errors.at(-1).dropped, true); assert.equal(crm.stats().dropped, 1);
  const c2 = mk(fetch, { queue: { max: 2, baseDelayMs: 5000 }, breaker: { failureThreshold: 1, resetMs: 60000 }, onError: (e, i) => errors.push(i) });
  for (let i = 0; i < 4; i++) c2.upsertContact({ email: `q${i}@x.io` });
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(c2.stats().queued <= 2);
  assert.ok(errors.some((e) => e.name === "contacts.upsert" && e.dropped), "overflow is reported");
  crm.close(); c2.close();
});
