import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { OrlaCRM, OrlaError } from "../src/index.js";

function mock(handler) {
  const seen = [];
  const server = http.createServer(async (req, res) => {
    let b = ""; for await (const c of req) b += c;
    seen.push({ method: req.method, url: req.url, headers: req.headers, body: b && JSON.parse(b) });
    handler(seen.length, req, res);
  });
  return new Promise((r) => server.listen(0, () => r({ server, seen, url: `http://127.0.0.1:${server.address().port}` })));
}
const json = (res, status, obj, h = {}) => { res.writeHead(status, { "Content-Type": "application/json", ...h }); res.end(JSON.stringify(obj)); };

test("sends bearer key, JSON body and a stable idempotency key across retries", async () => {
  const m = await mock((n, req, res) => (n < 3 ? json(res, 503, { error: { code: "x", message: "down" } }) : json(res, 200, { data: { id: "1" }, created: true })));
  const crm = new OrlaCRM({ apiKey: "orla_live_aaaaaaaa_" + "x".repeat(43), baseUrl: m.url, maxRetries: 3 });
  crm._delay = () => 1;
  const out = await crm.contacts.upsert({ email: "a@b.co" });
  assert.equal(out.created, true);
  assert.equal(m.seen.length, 3);
  assert.ok(m.seen[0].headers.authorization.startsWith("Bearer orla_live_"));
  assert.equal(new Set(m.seen.map((s) => s.headers["idempotency-key"])).size, 1);
  assert.equal(m.seen[0].url, "/api/crm/v1/contacts/upsert");
  m.server.close();
});

test("does not retry 4xx and exposes code, status and requestId", async () => {
  const m = await mock((n, req, res) => json(res, 403, { error: { code: "forbidden", message: "Missing scope: x", requestId: "r1" } }));
  const crm = new OrlaCRM({ apiKey: "k", baseUrl: m.url });
  await assert.rejects(() => crm.contacts.get("abc"), (e) => e instanceof OrlaError && e.status === 403 && e.code === "forbidden" && e.requestId === "r1");
  assert.equal(m.seen.length, 1);
  m.server.close();
});

test("times out and reports a timeout error", async () => {
  const m = await mock(() => {});
  const crm = new OrlaCRM({ apiKey: "k", baseUrl: m.url, timeoutMs: 50, maxRetries: 1 });
  crm._delay = () => 1;
  await assert.rejects(() => crm.me(), { code: "timeout" });
  assert.equal(m.seen.length, 2);
  m.server.closeAllConnections(); m.server.close();
});

test("429 honours Retry-After and listAll follows cursors", async () => {
  let call = 0;
  const m = await mock((n, req, res) => {
    call++;
    if (call === 1) return json(res, 429, { error: { code: "rate_limited", message: "slow" } }, { "Retry-After": "0" });
    const u = new URL(req.url, "http://x");
    return u.searchParams.get("cursor") ? json(res, 200, { data: [{ id: "3" }], nextCursor: null }) : json(res, 200, { data: [{ id: "1" }, { id: "2" }], nextCursor: "c1" });
  });
  const crm = new OrlaCRM({ apiKey: "k", baseUrl: m.url });
  const ids = [];
  for await (const c of crm.contacts.listAll({ limit: 2, tag: "vip" })) ids.push(c.id);
  assert.deepEqual(ids, ["1", "2", "3"]);
  assert.match(m.seen.at(-1).url, /cursor=c1/);
  m.server.close();
});

test("requires an apiKey", () => assert.throws(() => new OrlaCRM({}), /apiKey/));
