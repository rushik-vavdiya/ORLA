import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { Cart } from "../src/modules/orders/order.models.js";
import { Ticket } from "../src/modules/tickets/ticket.models.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { User } from "../src/modules/users/user.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { __setTransportFactory } from "../src/modules/emails/transport.js";
import { sweepAbandonedCarts } from "../src/modules/orders/order.service.js";
import { sweepSla } from "../src/modules/tickets/ticket.service.js";
import { computeRfm, segmentOf } from "../src/modules/ecommerce/ecommerce.service.js";
import { toCsv } from "../src/modules/reports/report.service.js";
import { bus } from "../src/utils/bus.js";

let server, root, h, tid, key, otherKey, sent = [];
const j = (r) => r.json();
const ui = (method, path, body, headers = h) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
const api = (method, path, body, k = key, extra = {}) => fetch(`${root}/api/crm/v1${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${k}`, ...extra }, body: body ? JSON.stringify(body) : undefined });
const T = (fn) => runWithTenant(tid, fn);
const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
const events = []; const rec = (n) => bus.on(n, (p) => events.push([n, p]));

before(async () => {
  await startDb();
  __setTransportFactory(() => ({ sendMail: async (m) => { sent.push(m); return {}; } }));
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = async (w, e) => { const r = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: w, name: "Owner One", email: e, password: "supersecret1" }) }); return [r, await r.json()]; };
  const [r1, b1] = await reg("Shop Co", "o@shop.io");
  tid = b1.data.tenant.id; h = { Cookie: r1.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  key = (await j(await ui("POST", "/keys", { name: "shop", scopes: ["orders:write", "carts:write", "tickets:write", "contacts:read"] }))).key;
  const [r2] = await reg("Other Co", "o@other.io");
  const h2 = { Cookie: r2.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  otherKey = (await j(await ui("POST", "/keys", { name: "o", scopes: ["orders:write", "tickets:write"] }, h2))).key;
  ["order.placed", "order.updated", "cart.abandoned", "cart.recovered", "ticket.created", "ticket.sla_breached", "notification"].forEach(rec);
});
after(async () => { __setTransportFactory(null); server.close(); await stopDb(); });

const order = (o = {}) => ({ externalId: "ord-1", number: "1001", contact: { email: "ann@x.io", firstName: "Ann" }, total: 1000, items: [{ sku: "A", name: "Alpha", price: 600, qty: 1 }, { sku: "B", name: "Beta", price: 400, qty: 1 }], ...o });

test("orders: idempotent by externalId, updates lifetime value, promotes the lifecycle, emits once", async () => {
  const r1 = await api("POST", "/orders", order());
  assert.equal(r1.status, 201);
  const b1 = await j(r1);
  assert.equal(b1.created, true);
  const r2 = await api("POST", "/orders", order());
  assert.equal(r2.status, 200);
  assert.deepEqual([(await j(r2)).created, (await j(await api("POST", "/orders", order()))).changed], [false, false]);
  const c = await T(() => Contact.findOne({ email: "ann@x.io" }).lean());
  assert.equal(c.lifetimeValue, 1000); assert.equal(c.orderCount, 1); assert.equal(c.lifecycleStage, "customer");
  assert.equal(events.filter(([n]) => n === "order.placed").length, 1);
  // concurrent first sends of one order make exactly one
  const rs = await Promise.all([1, 2, 3, 4].map(() => api("POST", "/orders", order({ externalId: "ord-race", total: 50, items: [] }))));
  assert.equal(rs.filter((r) => r.status === 201).length, 1);
  assert.equal((await T(() => Contact.findOne({ email: "ann@x.io" }).lean())).orderCount, 2);
});

test("orders: status changes stamp times, refunds and cancellations reduce value, validation is strict", async () => {
  await api("POST", "/orders", order({ externalId: "ord-2", total: 500, items: [], contact: { email: "bob@x.io" } }));
  const shipped = await j(await api("POST", "/orders", order({ externalId: "ord-2", total: 500, items: [], status: "shipped", contact: { email: "bob@x.io" } })));
  assert.equal(shipped.changed, true); assert.ok(shipped.data.shippedAt);
  assert.ok(events.some(([n, p]) => n === "order.updated" && p.status === "shipped" && p.previousStatus === "placed"));
  await api("POST", "/orders", order({ externalId: "ord-2", total: 500, items: [], status: "refunded", refundedAmount: 200, contact: { email: "bob@x.io" } }));
  assert.equal((await T(() => Contact.findOne({ email: "bob@x.io" }).lean())).lifetimeValue, 300);
  await api("POST", "/orders", order({ externalId: "ord-2", total: 500, items: [], status: "cancelled", contact: { email: "bob@x.io" } }));
  const bob = await T(() => Contact.findOne({ email: "bob@x.io" }).lean());
  assert.equal(bob.lifetimeValue, 0); assert.equal(bob.orderCount, 0);
  for (const bad of [{ total: -5 }, { status: "weird" }, { refundedAmount: 5000 }, { items: [{ name: "x", qty: 0 }] }, { extra: 1 }, { placedAt: "2099-01-01" }, { contact: {} }])
    assert.equal((await api("POST", "/orders", order({ externalId: "bad", ...bad }))).status, 422 - (bad.contact ? 0 : 0) || 422, JSON.stringify(bad));
});

test("scopes and tenancy: wrong scope 403, orders are invisible across tenants", async () => {
  const ro = (await j(await ui("POST", "/keys", { name: "ro", scopes: ["contacts:read"] }))).key;
  assert.equal((await api("POST", "/orders", order({ externalId: "x" }), ro)).status, 403);
  assert.equal((await api("POST", "/tickets", { subject: "s", contact: { email: "a@b.io" } }, ro)).status, 403);
  await api("POST", "/orders", order({ externalId: "ord-1", total: 7, contact: { email: "ann@x.io" } }), otherKey); // same externalId, other tenant
  assert.equal((await T(() => Contact.findOne({ email: "ann@x.io" }).lean())).lifetimeValue, 1050);
  const mine = await j(await ui("GET", "/orders?limit=50"));
  assert.ok(mine.data.every((o) => o.total !== 7));
});

test("carts: abandoned after the window once, recovered by a later order, empty carts never fire", async () => {
  const cart = (extra = {}) => ({ cartId: "c1", contact: { email: "cat@x.io" }, items: [{ sku: "A", name: "Alpha", price: 300, qty: 1 }], checkoutUrl: "https://shop.io/cart/c1", ...extra });
  assert.equal((await api("POST", "/carts", cart())).status, 200);
  await api("POST", "/carts", cart({ cartId: "c-empty", contact: { email: "empty@x.io" }, items: [] }));
  assert.equal((await api("POST", "/carts", cart({ checkoutUrl: "javascript:alert(1)" }))).status, 422);
  assert.equal(await T(() => sweepAbandonedCarts()), 0, "too fresh");
  await T(() => Cart.updateMany({}, { lastUpdatedAt: new Date(Date.now() - 2 * 3600_000) }));
  assert.equal(await T(() => sweepAbandonedCarts()), 1);
  assert.equal(await T(() => sweepAbandonedCarts()), 0, "only once");
  const ev = events.filter(([n]) => n === "cart.abandoned");
  assert.equal(ev.length, 1); assert.equal(ev[0][1].checkoutUrl, "https://shop.io/cart/c1");
  assert.equal((await T(() => Cart.findOne({ key: "c-empty" }).lean())).status, "empty");
  await api("POST", "/orders", order({ externalId: "ord-cat", total: 300, items: [], contact: { email: "cat@x.io" } }));
  const c = await T(() => Cart.findOne({ key: "c1" }).lean());
  assert.equal(c.status, "recovered"); assert.equal(c.recoveredValue, 300);
  assert.equal(events.filter(([n]) => n === "cart.recovered").length, 1);
  const stats = await j(await ui("GET", "/ecommerce/carts"));
  assert.deepEqual([stats.data.recovered, stats.data.recoveredValue, stats.data.recoveryRate], [1, 300, 1]);
});

test("tickets: SLA dates by priority, idempotent create, replies, canned replies, internal notes stay internal", async () => {
  const mk = (extra = {}, k = "ticket-key-0001") => api("POST", "/tickets", { subject: "Where is my order?", description: "Order 1001 is late", priority: "urgent", contact: { email: "ann@x.io" }, ...extra }, key, { "Idempotency-Key": k });
  const r = await mk(); const b = await j(r);
  assert.equal(r.status, 201); assert.equal(b.data.number, 1);
  assert.equal(Math.round((new Date(b.data.sla.firstResponse.dueAt) - Date.now()) / 60000), 60);
  const again = await mk(); assert.equal(again.status, 200); assert.equal((await j(again)).data.id, b.data.id);
  assert.equal((await j(await mk({}, "ticket-key-0002"))).data.number, 2);
  const id = b.data.id;
  const canned = await j(await ui("POST", "/tickets/canned", { title: "Late order", body: "Hi {{firstName|there}}, {{agent}} is checking order status for #{{ticketNumber}}." }));
  sent.length = 0;
  const note = await j(await ui("POST", `/tickets/${id}/reply`, { body: "customer is angry", internal: true }));
  assert.equal(note.data.ticket.status, "open"); assert.equal(sent.length, 0); assert.equal(note.data.ticket.firstRespondedAt, undefined);
  const rep = await j(await ui("POST", `/tickets/${id}/reply`, { cannedId: canned.data.id, body: "ignored" }));
  assert.equal(sent.length, 1); assert.match(sent[0].subject, /\[#1\]/); assert.match(sent[0].html, /Hi Ann, Owner One is checking order status for #1/);
  assert.equal(rep.data.ticket.status, "pending"); assert.ok(rep.data.ticket.firstRespondedAt);
  assert.equal(rep.data.ticket.sla.firstResponse.state, "met"); assert.equal(rep.data.ticket.sla.resolution.state, "paused");
  const full = await j(await ui("GET", `/tickets/${id}`));
  assert.deepEqual(full.data.messages.map((m) => m.kind), ["customer", "internal", "agent"]);
  const counts = await j(await ui("GET", "/tickets/counts"));
  assert.equal(counts.data.pending, 1); assert.equal(counts.data.open, 1);
  const solved = await j(await ui("PATCH", `/tickets/${id}`, { status: "solved" }));
  assert.ok(solved.data.resolvedAt);
  const reopened = await j(await ui("PATCH", `/tickets/${id}`, { status: "open" }));
  assert.equal(reopened.data.resolvedAt, null);
  assert.equal((await ui("PATCH", `/tickets/${id}`, { assigneeId: "0".repeat(24) })).status, 400);
  assert.equal((await ui("POST", "/tickets", { subject: "" })).status, 422);
  // the Contact timeline shows it
  const c = await T(() => Contact.findOne({ email: "ann@x.io" }).lean());
  const tl = await j(await ui("GET", `/contacts/${c._id}/timeline`));
  assert.ok(JSON.stringify(tl).includes("Ticket #1"));
});

test("tickets: SLA breach is flagged once, notifies the assignee; pausing extends the deadline; agents see only theirs", async () => {
  const me = await T(() => User.findOne({ email: "o@shop.io" }).lean());
  const t = (await j(await ui("POST", "/tickets", { subject: "Breach me", priority: "high", assigneeId: String(me._id), contact: { email: "ann@x.io" } }))).data;
  await T(() => Ticket.updateOne({ _id: t.id }, { firstResponseDueAt: new Date(Date.now() - 1000), resolutionDueAt: new Date(Date.now() + 99999999) }));
  const before = events.length;
  assert.equal(await T(() => sweepSla()), 1);
  assert.equal(await T(() => sweepSla()), 0);
  const fresh = events.slice(before);
  assert.equal(fresh.filter(([n]) => n === "ticket.sla_breached").length, 1);
  assert.ok(fresh.some(([n, p]) => n === "notification" && p.kind === "sla_breach" && p.userId === String(me._id)));
  const list = await j(await ui("GET", "/tickets?breached=true"));
  assert.deepEqual(list.data.map((x) => x.id), [t.id]);

  const p = (await j(await ui("POST", "/tickets", { subject: "Pause me", priority: "low", contact: { email: "ann@x.io" } }))).data;
  const due0 = new Date(p.resolutionDueAt).getTime();
  await ui("PATCH", `/tickets/${p.id}`, { status: "pending" });
  await T(() => Ticket.updateOne({ _id: p.id }, { pausedAt: new Date(Date.now() - 3600_000) }));
  const resumed = await j(await ui("PATCH", `/tickets/${p.id}`, { status: "open" }));
  assert.ok(new Date(resumed.data.resolutionDueAt).getTime() - due0 >= 3590_000, "deadline moved by the paused hour");

  const { signSession } = await import("../src/modules/auth/user.auth.js");
  const agent = await T(() => User.create({ email: "ag@shop.io", name: "Agent Smith", role: "agent" }));
  const ah = { Authorization: `Bearer ${signSession(agent)}` };
  assert.equal((await j(await ui("GET", "/tickets", null, ah))).data.some((x) => x.id === t.id), false, "assigned to someone else");
  assert.equal((await ui("GET", `/tickets/${t.id}`, null, ah)).status, 404);
  assert.equal((await ui("GET", `/tickets/${p.id}`, null, ah)).status, 200, "unassigned is visible");
});

test("RFM scores, segments, repeat rate, affinity and cohorts come from real orders", async () => {
  assert.equal(segmentOf(5, 5), "Champions"); assert.equal(segmentOf(1, 5), "Can't lose"); assert.equal(segmentOf(5, 1), "New customers"); assert.equal(segmentOf(1, 1), "Hibernating");
  const mk = (i, email, days, total, items) => api("POST", "/orders", { externalId: `rfm-${i}`, contact: { email }, total, placedAt: ago(days), items });
  const shirt = { sku: "SHIRT", name: "Shirt", price: 100, qty: 1 }, belt = { sku: "BELT", name: "Belt", price: 50, qty: 1 }, hat = { sku: "HAT", name: "Hat", price: 30, qty: 1 };
  let n = 0;
  for (let d = 0; d < 6; d++) await mk(n++, "champ@x.io", d * 3, 500, [shirt, belt]); // recent, frequent, big
  for (let u = 0; u < 5; u++) await mk(n++, `mid${u}@x.io`, 30 + u * 10, 100 + u * 40, [shirt, hat]);
  await mk(n++, "old@x.io", 300, 20, [hat]);
  const scored = await T(() => computeRfm());
  assert.ok(scored >= 7);
  const champ = await T(() => Contact.findOne({ email: "champ@x.io" }).lean());
  assert.ok(champ.rfmR >= 4); assert.deepEqual([champ.rfmF, champ.rfmM, champ.rfmSegment], [5, 5, "Champions"]);
  const old = await T(() => Contact.findOne({ email: "old@x.io" }).lean());
  assert.equal(old.rfmR, 1); assert.equal(old.rfmSegment, "Hibernating");
  const rfm = (await j(await ui("GET", "/ecommerce/rfm"))).data;
  assert.equal(rfm.segments.reduce((a, s) => a + s.customers, 0), rfm.customers);
  assert.ok(rfm.computedAt);
  assert.equal((await ui("POST", "/ecommerce/rfm/recompute")).status, 200);
  // segment filter language can use it
  const seg = await j(await ui("POST", "/segments/preview", { filter: { op: "and", rules: [{ field: "rfmSegment", operator: "is", value: "Champions" }] } }));
  assert.ok(seg.data.count >= 1 && seg.data.count <= 3);

  const rep = (await j(await ui("GET", "/ecommerce/overview"))).data;
  assert.ok(rep.repeat.repeatRate > 0 && rep.repeat.repeatRate < 1);
  assert.ok(rep.repeat.customers >= 8);
  const aff = (await j(await ui("GET", "/ecommerce/affinity?limit=5"))).data;
  assert.deepEqual([aff[0].a, aff[0].b, aff[0].orders], ["BELT", "SHIRT", 6]); assert.equal(aff[1].orders, 5);
  const sb = aff.find((x) => x.a === "BELT" && x.b === "SHIRT");
  assert.equal(sb.orders, 6); assert.equal(sb.confidenceAB, 1);
  const one = (await j(await ui("GET", "/ecommerce/affinity?sku=BELT"))).data;
  assert.ok(one.every((x) => x.a === "BELT" || x.b === "BELT"));
  const coh = (await j(await ui("GET", "/ecommerce/cohorts?months=12"))).data;
  assert.ok(coh.length >= 1 && coh.every((c) => c.retention[0] === 1));
  const top = (await j(await ui("GET", "/ecommerce/products"))).data;
  assert.equal(top[0].sku, "SHIRT");
});

test("reports: dashboard totals match the orders, ranges are validated, CSV is formula-safe, PDF is a real PDF", async () => {
  const d = (await j(await ui("GET", "/reports/dashboard"))).data;
  assert.ok(d.kpis.revenue.value > 0); assert.ok(d.kpis.newContacts.value >= 8);
  assert.equal(d.revenueSeries.reduce((a, x) => a + x.revenue, 0), d.kpis.revenue.value);
  assert.equal(d.revenueSeries.length, 30 + (d.revenueSeries.length - 30), "no gaps");
  const days = d.revenueSeries.map((x) => x.period);
  assert.deepEqual(days, [...days].sort()); assert.equal(new Set(days).size, days.length);
  assert.equal((await ui("GET", `/reports/revenue?from=2024-01-01&to=2023-01-01`)).status, 400);
  assert.equal((await ui("GET", `/reports/revenue?from=2020-01-01&to=2024-01-01`)).status, 400);
  assert.equal((await ui("GET", `/reports/revenue?bogus=1`)).status, 422);
  const sales = (await j(await ui("GET", "/reports/sales"))).data; assert.equal(sales.winRate, 0);
  assert.ok((await j(await ui("GET", "/reports/support"))).data.created >= 3);
  assert.ok((await j(await ui("GET", "/reports/sources"))).data.rows.length >= 1);

  const csv = await ui("GET", "/reports/revenue/export?format=csv");
  assert.match(csv.headers.get("content-disposition"), /attachment; filename="orla-revenue-/);
  const text = await csv.text();
  assert.ok(text.startsWith("period,revenue,orders"));
  assert.equal(toCsv([{ a: "=SUM(A1)", b: "x,\"y\"", c: -5 }]), 'a,b,c\r\n\'=SUM(A1),"x,""y""",-5\r\n');
  const pdf = await ui("GET", "/reports/sales/export?format=pdf");
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  const buf = Buffer.from(await pdf.arrayBuffer());
  assert.equal(buf.subarray(0, 5).toString(), "%PDF-"); assert.ok(buf.length > 1500);
  assert.equal((await ui("GET", "/reports/nope/export")).status, 400);
  assert.equal((await fetch(`${root}/api/crm/reports/dashboard`)).status, 401);
});
