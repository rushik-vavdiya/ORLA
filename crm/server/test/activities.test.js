import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { nextDue } from "../src/modules/activities/activity.service.js";
import { User } from "../src/modules/users/user.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { signSession } from "../src/modules/auth/user.auth.js";
import { bus } from "../src/utils/bus.js";

let server, root, owner, agent;
const call = (t, method, path, body) => fetch(root + "/api/crm" + path, { method, headers: { "Content-Type": "application/json", ...t.h }, body: body ? JSON.stringify(body) : undefined });
const j = async (r) => (r.status === 204 ? null : r.json());
const iso = (d) => new Date(d).toISOString();
const day = 86400000;

before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Acme", name: "Olive Owner", email: "o@a.io", password: "supersecret1" }) });
  const u = (await reg.json()).data;
  owner = { id: u.id, tenantId: u.tenant.id, h: { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl } };
  const a = await runWithTenant(u.tenant.id, () => User.create({ email: "agent@a.io", name: "Ravi Agent", role: "agent" }));
  agent = { id: String(a._id), h: { Authorization: `Bearer ${signSession(a)}` } };
});
after(async () => { server.close(); await stopDb(); });

test("tasks: create, assign, overdue flag, complete is idempotent", async () => {
  const t = (await j(await call(owner, "POST", "/activities", { type: "task", title: "Call back", dueAt: iso(Date.now() - day), assigneeId: agent.id }))).data;
  const list = (await j(await call(owner, "GET", "/activities?status=overdue"))).data;
  assert.equal(list.length, 1); assert.equal(list[0].overdue, true);
  const c1 = await j(await call(owner, "POST", `/activities/${t.id}/complete`));
  const c2 = await j(await call(owner, "POST", `/activities/${t.id}/complete`));
  assert.equal(c1.data.doneAt, c2.data.doneAt);
  assert.equal((await j(await call(owner, "GET", "/activities?status=overdue"))).data.length, 0);
  assert.equal((await j(await call(owner, "GET", "/activities?status=done"))).data.length, 1);
  await call(owner, "POST", `/activities/${t.id}/reopen`);
  assert.equal((await j(await call(owner, "GET", "/activities?status=open"))).data.length, 1);
});

test("recurring tasks spawn exactly one next occurrence, even on concurrent completes", async () => {
  const start = new Date("2027-01-31T09:00:00Z");
  const t = (await j(await call(owner, "POST", "/activities", { type: "task", title: "Weekly sync", dueAt: iso(start), remindAt: iso(+start - 3600000), recurrence: { freq: "weekly", interval: 1 } }))).data;
  const rs = await Promise.all([1, 2, 3, 4].map(async () => j(await call(owner, "POST", `/activities/${t.id}/complete`))));
  assert.equal(rs.filter((r) => r.next).length, 1);
  const next = rs.find((r) => r.next).next;
  assert.equal(next.dueAt, iso(+start + 7 * day));
  assert.equal(next.remindAt, iso(+start + 7 * day - 3600000));
  assert.ok(!next.doneAt);
  assert.equal((await j(await call(owner, "GET", "/activities?type=task&status=open&from=2027-01-01&to=2027-03-01"))).data.filter((x) => x.title === "Weekly sync").length, 1);
  assert.equal(nextDue("2027-01-31T00:00:00Z", { freq: "monthly", interval: 1 }).toISOString().slice(0, 7), "2027-03"); // JS month overflow documented
  assert.equal(nextDue("2027-01-01T00:00:00Z", { freq: "daily", interval: 3 }).toISOString().slice(0, 10), "2027-01-04");
  // until stops the series
  const last = (await j(await call(owner, "POST", "/activities", { type: "task", title: "Ends", dueAt: iso(start), recurrence: { freq: "daily", until: iso(+start + 1000) } }))).data;
  assert.equal((await j(await call(owner, "POST", `/activities/${last.id}/complete`))).next, null);
});

test("today view groups overdue, today, reminders and upcoming for the user", async () => {
  const now = Date.now();
  const mk = (title, dueAt, extra = {}) => call(owner, "POST", "/activities", { type: "task", title, dueAt: iso(dueAt), assigneeId: agent.id, ...extra });
  const from = new Date(now - 3600_000), to = new Date(now + 6 * 3600_000);
  await mk("overdue-1", now - 3 * day); await mk("today-1", now + 3600_000); await mk("later-3d", now + 3 * day);
  await mk("remind-me", now + 10 * day, { remindAt: iso(now - 1000) });
  await call(owner, "POST", "/activities", { type: "task", title: "someone else's", dueAt: iso(now), assigneeId: owner.id });
  const v = (await j(await call(agent, "GET", `/activities/today?from=${from.toISOString()}&to=${to.toISOString()}`))).data;
  assert.deepEqual(v.overdue.map((x) => x.title), ["overdue-1", "Call back"]); // "Call back" was reopened earlier
  assert.deepEqual(v.today.map((x) => x.title), ["today-1"]);
  assert.deepEqual(v.reminders.map((x) => x.title), ["remind-me"]);
  assert.ok(v.upcoming.some((x) => x.title === "later-3d"));
  assert.equal(v.counts.today, 1);
});

test("calendar range returns only items inside the window; calls and meetings work", async () => {
  await call(owner, "POST", "/activities", { type: "meeting", title: "Demo", dueAt: "2027-06-10T10:00:00Z", durationMin: 30 });
  await call(owner, "POST", "/activities", { type: "call", title: "Intro call", dueAt: "2027-06-20T10:00:00Z" });
  const r = (await j(await call(owner, "GET", "/activities?from=2027-06-01&to=2027-06-15"))).data;
  assert.deepEqual(r.map((x) => x.title), ["Demo"]);
});

test("notes: @mentions resolve to users and raise a notification", async () => {
  const seen = []; const h = (e) => seen.push(e); bus.on("notification", h);
  const c = (await j(await call(owner, "POST", "/contacts", { email: "n@x.io" }))).data;
  await call(owner, "POST", `/contacts/${c.id}/notes`, { body: "Please follow up @ravi about pricing, also @nobody" });
  bus.off("notification", h);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].userId, agent.id); assert.equal(seen[0].kind, "mention");
  const task = await call(owner, "POST", "/activities", { type: "task", title: "assigned", assigneeId: agent.id, contactId: c.id });
  assert.equal(task.status, 201);
});

test("validation and RBAC: agents only see their own, cannot delete; bad payloads rejected", async () => {
  for (const bad of [{ type: "task" }, { type: "note" }, { type: "call", title: "x", recurrence: { freq: "daily" } }, { type: "email", title: "x" }, { type: "task", title: "x", assigneeId: "nope" }])
    assert.equal((await call(owner, "POST", "/activities", bad)).status, 422, JSON.stringify(bad));
  const mine = (await j(await call(agent, "GET", "/activities"))).data;
  assert.ok(mine.length > 0 && mine.every((a) => a.assigneeId === agent.id));
  const ownersTask = (await j(await call(owner, "GET", `/activities?assigneeId=${owner.id}&limit=1`))).data[0];
  assert.equal((await call(agent, "POST", `/activities/${ownersTask.id}/complete`)).status, 404);
  assert.equal((await call(agent, "DELETE", `/activities/${mine[0].id}`)).status, 403);
  // agent has no access to the API-key settings
  assert.equal((await call(agent, "GET", "/keys")).status, 403);
});
