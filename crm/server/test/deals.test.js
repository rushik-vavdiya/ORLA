import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { OrlaCRM } from "../../packages/orla-crm-sdk/src/index.js";
import { Deal } from "../src/modules/deals/deal.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { bus } from "../src/utils/bus.js";

let server, root, A, B; // tenant fixtures
const call = (h, method, path, body) => fetch(root + "/api/crm" + path, { method, headers: { "Content-Type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
const j = async (r) => (r.status === 204 ? null : r.json());

async function tenant(name, email) {
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: name, name: "Owner One", email, password: "supersecret1" }) });
  const body = (await reg.json()).data;
  const h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  const key = (await j(await call(h, "POST", "/keys", { name: "k", scopes: ["deals:write", "contacts:*"] }))).key;
  const pipes = (await j(await call(h, "GET", "/deals/pipelines"))).data;
  return { h, user: body, tenantId: body.tenant.id, pipe: pipes[0], crm: new OrlaCRM({ apiKey: key, baseUrl: root, maxRetries: 0 }) };
}
const stage = (t, name) => t.pipe.stages.find((s) => s.name === name).id;
const mkDeal = async (t, body) => (await j(await call(t.h, "POST", "/deals", { pipelineId: t.pipe.id, ...body }))).data;

before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  A = await tenant("Alpha", "o@alpha.io");
  B = await tenant("Beta", "o@beta.io");
});
after(async () => { server.close(); await stopDb(); });

test("a new workspace gets a default pipeline with stage probabilities", () => {
  assert.equal(A.pipe.name, "Sales");
  assert.deepEqual(A.pipe.stages.map((s) => s.kind), ["open", "open", "open", "open", "won", "lost"]);
  assert.equal(A.pipe.isDefault, true);
});

test("create deal defaults to first stage; move records history, won sets customer; lost needs a reason", async () => {
  const contact = (await A.crm.contacts.upsert({ email: "buyer@x.io" })).data;
  const events = []; const h = (n, p) => events.push(n); bus.on("*", h);
  const d = await mkDeal(A, { title: "Big order", value: 1000, contactId: contact.id });
  assert.equal(d.stageId, stage(A, "New lead"));
  assert.equal(d.status, "open");
  const moved = (await j(await call(A.h, "POST", `/deals/${d.id}/move`, { stageId: stage(A, "Qualified") }))).data;
  assert.equal(moved.stageId, stage(A, "Qualified"));
  const raw = await runWithTenant(A.tenantId, () => Deal.findById(d.id).lean());
  assert.equal(raw.stageHistory.length, 2);
  assert.ok(raw.stageHistory[0].leftAt && raw.stageHistory[1].leftAt === null);

  const lost = await call(A.h, "POST", `/deals/${d.id}/move`, { stageId: stage(A, "Lost") });
  assert.equal(lost.status, 400);
  const lost2 = (await j(await call(A.h, "POST", `/deals/${d.id}/move`, { stageId: stage(A, "Lost"), lostReason: "Price" }))).data;
  assert.equal(lost2.status, "lost"); assert.equal(lost2.lostReason, "Price");
  const won = (await j(await call(A.h, "POST", `/deals/${d.id}/move`, { stageId: stage(A, "Won") }))).data;
  assert.equal(won.status, "won"); assert.equal(won.lostReason, null);
  bus.off("*", h);
  assert.ok(events.includes("deal.created") && events.filter((e) => e === "deal.stage_changed").length === 3);
  assert.equal((await A.crm.contacts.get(contact.id)).data.lifecycleStage, "customer");
  const tl = await j(await call(A.h, "GET", `/contacts/${contact.id}/timeline`));
  assert.ok(tl.data.some((a) => a.title.includes("moved to Won")));
});

test("moving to a stage of another pipeline is rejected", async () => {
  const p2 = (await j(await call(A.h, "POST", "/deals/pipelines", { name: "Partners", stages: [{ name: "Intro", probability: 20, kind: "open" }, { name: "Signed", probability: 100, kind: "won" }] }))).data;
  const d = await mkDeal(A, { title: "x" });
  const r = await call(A.h, "POST", `/deals/${d.id}/move`, { stageId: String(p2.stages[0]._id) });
  assert.equal(r.status, 400);
});

test("board totals and weighted value come from the aggregate", async () => {
  const t = await tenant("BoardCo", "o@board.io");
  await mkDeal(t, { title: "a", value: 1000 });
  await mkDeal(t, { title: "b", value: 500 });
  const c = await mkDeal(t, { title: "c", value: 2000 });
  await call(t.h, "POST", `/deals/${c.id}/move`, { stageId: stage(t, "Proposal") });
  const { data } = await j(await call(t.h, "GET", `/deals/board?pipelineId=${t.pipe.id}`));
  const col = (n) => data.columns.find((x) => x.stage.name === n);
  assert.deepEqual([col("New lead").count, col("New lead").value, col("New lead").weighted], [2, 1500, 150]);
  assert.deepEqual([col("Proposal").count, col("Proposal").value, col("Proposal").weighted], [1, 2000, 1200]);
  assert.equal(col("New lead").deals.length, 2);
});

test("forecast weights open deals by stage probability and groups by close month", async () => {
  const t = await tenant("FcCo", "o@fc.io");
  await mkDeal(t, { title: "a", value: 1000, expectedCloseDate: "2027-03-15" });
  const b = await mkDeal(t, { title: "b", value: 1000, expectedCloseDate: "2027-03-20" });
  await call(t.h, "POST", `/deals/${b.id}/move`, { stageId: stage(t, "Negotiation") });
  await mkDeal(t, { title: "c", value: 400 });
  const done = await mkDeal(t, { title: "won", value: 9999, expectedCloseDate: "2027-03-01" });
  await call(t.h, "POST", `/deals/${done.id}/move`, { stageId: stage(t, "Won") });
  const f = (await j(await call(t.h, "GET", "/deals/forecast"))).data;
  const mar = f.months.find((m) => m.month === "2027-03");
  assert.deepEqual([mar.value, mar.weighted, mar.count], [2000, 900, 2]); // 1000*10% + 1000*80%
  assert.equal(f.months.at(-1).month, "none");
  assert.equal(f.total, 2400);
  assert.equal(f.weighted, 940);
});

test("stage duration analytics and rotting alerts", async () => {
  const t = await tenant("RotCo", "o@rot.io");
  const d = await mkDeal(t, { title: "slow" });
  const fresh = await mkDeal(t, { title: "fresh" });
  const tenDays = new Date(Date.now() - 10 * 86400000), twentyDays = new Date(Date.now() - 20 * 86400000);
  await runWithTenant(t.tenantId, () => Deal.updateOne({ _id: d.id }, { $set: { stageEnteredAt: twentyDays, "stageHistory.0.enteredAt": twentyDays } }));
  assert.equal((await j(await call(t.h, "GET", "/deals/rotting"))).data.map((x) => x.title).join(), "slow");
  assert.equal((await j(await call(t.h, "GET", `/deals/${d.id}`))).data.rotting, true);
  assert.equal((await j(await call(t.h, "GET", `/deals/${fresh.id}`))).data.rotting, false);
  // finish a 10 day visit in New lead, then analyse
  await runWithTenant(t.tenantId, () => Deal.updateOne({ _id: fresh.id }, { $set: { "stageHistory.0.enteredAt": tenDays } }));
  await call(t.h, "POST", `/deals/${fresh.id}/move`, { stageId: stage(t, "Qualified") });
  const st = (await j(await call(t.h, "GET", `/deals/analytics/stages?pipelineId=${t.pipe.id}`))).data;
  const nl = st.find((s) => s.name === "New lead");
  assert.equal(nl.avgDays, 10);
  assert.equal(nl.current, 1);
  assert.equal(nl.avgCurrentDays, 20);
  assert.equal(st.find((s) => s.name === "Qualified").current, 1);
});

test("removing a stage that holds deals is blocked; pipeline rules validated", async () => {
  const t = await tenant("StageCo", "o@stage.io");
  await mkDeal(t, { title: "x" });
  const keep = t.pipe.stages.filter((s) => s.name !== "New lead");
  assert.equal((await call(t.h, "PATCH", `/deals/pipelines/${t.pipe.id}`, { stages: keep })).status, 409);
  assert.equal((await call(t.h, "PATCH", `/deals/pipelines/${t.pipe.id}`, { stages: [{ name: "Only won", probability: 100, kind: "won" }, { name: "Lost", probability: 0, kind: "lost" }] })).status, 400);
  assert.equal((await call(t.h, "DELETE", `/deals/pipelines/${t.pipe.id}`)).status, 409);
});

test("public API creates a deal with an inline contact, idempotently; scope enforced", async () => {
  const body = { title: "Web lead", value: 250, contact: { email: "inline@x.io", firstName: "In" } };
  const first = await A.crm.deals.create(body, { idempotencyKey: "deal-key-0001" });
  const again = await A.crm.deals.create(body, { idempotencyKey: "deal-key-0001" });
  assert.equal(first.replayed, false); assert.equal(again.replayed, true);
  assert.equal(first.data.id, again.data.id);
  assert.equal((await A.crm.contacts.list({ email: "inline@x.io" })).data.length, 1);
  await assert.rejects(() => A.crm.deals.create({ title: "x", bogus: 1 }), { status: 422 });
  const ro = new OrlaCRM({ apiKey: (await j(await call(A.h, "POST", "/keys", { name: "ro", scopes: ["contacts:read"] }))).key, baseUrl: root, maxRetries: 0 });
  await assert.rejects(() => ro.deals.create({ title: "x" }), { status: 403 });
});

test("tenant isolation for deals and pipelines", async () => {
  const d = await mkDeal(A, { title: "private" });
  assert.equal((await call(B.h, "GET", `/deals/${d.id}`)).status, 404);
  assert.equal((await call(B.h, "POST", `/deals/${d.id}/move`, { stageId: stage(A, "Qualified") })).status, 404);
  assert.equal((await call(B.h, "DELETE", `/deals/${d.id}`)).status, 404);
  assert.equal((await call(B.h, "GET", `/deals/board?pipelineId=${A.pipe.id}`)).status, 404);
  const mine = (await j(await call(B.h, "GET", "/deals"))).data;
  assert.ok(!mine.some((x) => x.id === d.id));
});

test("deals list: cursor pagination and filters", async () => {
  const t = await tenant("ListCo", "o@list.io");
  for (let i = 0; i < 5; i++) await mkDeal(t, { title: `Deal ${i}`, value: i });
  const p1 = await j(await call(t.h, "GET", "/deals?limit=2"));
  const p2 = await j(await call(t.h, "GET", `/deals?limit=2&cursor=${p1.nextCursor}`));
  assert.equal(p1.data.length + p2.data.length, 4);
  assert.notEqual(p1.data[0].id, p2.data[0].id);
  assert.equal((await j(await call(t.h, "GET", "/deals?q=deal%203"))).data.length, 1);
  assert.equal((await call(t.h, "GET", "/deals?status[$ne]=open")).status, 422);
});
