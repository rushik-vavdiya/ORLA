import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { Job } from "../src/jobs/job.model.js";
import { drain } from "../src/jobs/queue.js";
import { Automation, AutomationRun } from "../src/modules/automations/automation.models.js";
import { EmailMessage } from "../src/modules/emails/email.models.js";
import { Activity } from "../src/modules/activities/activity.model.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { Deal } from "../src/modules/deals/deal.model.js";
import { User } from "../src/modules/users/user.model.js";
import { __setTransportFactory } from "../src/modules/emails/transport.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { startRun, runSteps, handleTrigger } from "../src/modules/automations/automation.engine.js";
import { tick } from "../src/jobs/scheduler.js";
import { bus, emit } from "../src/utils/bus.js";

let server, root, h, tid, recv, hits = [], sent = [], failMail = 0;
const call = (method, path, body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined });
const j = (r) => r.json();
const T = (fn) => runWithTenant(tid, fn);
const until = async (fn, ms = 3000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error("timed out"); };
const due = () => Job.updateMany({ status: "queued" }, { runAt: new Date(Date.now() - 1000) });
/** Runs the queue until nothing is due. Delay jobs stay queued, as in real life. */
const settle = async () => { await new Promise((r) => setTimeout(r, 120)); for (let i = 0; i < 6; i++) if (!(await drain())) break; };
const settleAll = async () => { await due(); await settle(); };
/** Each test starts with every earlier automation switched off, so tests cannot trigger each other. */
const reset = () => T(async () => {
  failMail = 0; await Automation.updateMany({}, { active: false }); await Job.deleteMany({ status: "queued" }); });
const mkAuto = async (body) => (await j(await call("POST", "/automations", { active: true, ...body }))).data;
const mkContact = async (b) => (await j(await call("POST", "/contacts", { consent: { marketing: true }, ...b }))).data;
/** Waits until n runs exist, draining the queue like the worker would. */
const runsReady = (autoId, n = 1) => until(async () => { await drain(); return (await runsOf(autoId)).length >= n; });
const runsOf = (autoId) => T(() => AutomationRun.find({ automationId: autoId }).sort({ startedAt: 1 }).lean());

before(async () => {
  await startDb();
  __setTransportFactory(() => ({ sendMail: async (m) => { if (failMail > 0) { failMail--; throw new Error("smtp down"); } sent.push(m); return {}; } }));
  recv = http.createServer(async (req, res) => { let b = ""; for await (const c of req) b += c; hits.push({ headers: req.headers, body: JSON.parse(b || "{}") }); res.end("ok"); });
  await new Promise((r) => recv.listen(0, "127.0.0.1", r));
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Auto Co", name: "Ana Owner", email: "a@auto.io", password: "supersecret1" }) });
  tid = (await reg.json()).data.tenant.id;
  h = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
});
after(async () => { __setTransportFactory(null); server.close(); recv.close(); await stopDb(); });

test("validation: bad triggers, unsafe fields, duplicate step ids and invalid filters are refused", async () => {
  await reset();
  const base = { name: "x", trigger: { type: "contact_created", config: {} }, steps: [{ id: "a", kind: "action", type: "add_tag", tag: "t" }] };
  assert.equal((await call("POST", "/automations", base)).status, 201);
  for (const bad of [
    { ...base, trigger: { type: "nope", config: {} } },
    { ...base, trigger: { type: "inbound_event", config: {} } },
    { ...base, steps: [{ id: "a", kind: "action", type: "update_field", field: "passwordHash", value: "x" }] },
    { ...base, steps: [{ id: "a", kind: "action", type: "update_field", field: "lifecycleStage", value: "customer" }] },
    { ...base, steps: [{ id: "a", kind: "action", type: "add_tag", tag: "t" }, { id: "a", kind: "delay", type: "delay", minutes: 5 }] },
    { ...base, steps: [{ id: "a", kind: "action", type: "send_email" }] },
    { ...base, steps: [{ id: "a", kind: "action", type: "run_shell", cmd: "rm -rf" }] },
    { ...base, steps: [] },
    { ...base, steps: [{ id: "a", kind: "delay", type: "delay", minutes: 0 }] },
  ]) assert.equal((await call("POST", "/automations", bad)).status, 422, JSON.stringify(bad.steps));
  assert.equal((await call("POST", "/automations", { ...base, conditions: { op: "and", rules: [{ field: "nope", operator: "is", value: 1 }] } })).status, 400);
});

test("trigger -> conditions -> actions -> delay -> action, with a run log", async () => {
  await reset();
  const a = await mkAuto({
    name: "Hot lead flow", trigger: { type: "tag_added", config: { tag: "hot" } },
    conditions: { op: "and", rules: [{ field: "city", operator: "is", value: "Mumbai" }] },
    steps: [
      { id: "own", kind: "action", type: "assign_owner", owner: "round_robin" },
      { id: "task", kind: "action", type: "create_task", title: "Call {{firstName}}", dueInDays: 0, assignee: "owner" },
      { id: "mail", kind: "action", type: "send_email", subject: "Hi {{firstName}}", bodyHtml: "<p>Hello {{firstName}}</p>" },
      { id: "wait", kind: "delay", type: "delay", minutes: 60 },
      { id: "stage", kind: "action", type: "change_stage", stage: "mql" },
      { id: "field", kind: "action", type: "update_field", field: "customFields.score_note", value: "followed up" },
    ],
  });
  const yes = await mkContact({ email: "mum@x.io", firstName: "Mira", city: "Mumbai" });
  const no = await mkContact({ email: "pun@x.io", firstName: "Pia", city: "Pune" });
  sent.length = 0;
  for (const c of [yes, no]) await call("POST", "/tags", {}).catch(() => {}), await T(() => import("../src/modules/contacts/contact.service.js").then((m) => m.addTags({ email: c.email }, ["hot"], { actor: { id: "t", name: "t", kind: "system" } })));
  await runsReady(a.id);
  await settle();
  const runs = await runsOf(a.id);
  assert.equal(runs.length, 1, "condition filtered out the Pune contact");
  assert.equal(String(runs[0].contactId), yes.id);
  assert.equal(runs[0].status, "waiting");
  assert.deepEqual(runs[0].log.map((l) => [l.stepId, l.status]), [["own", "ok"], ["task", "ok"], ["mail", "ok"], ["wait", "ok"]]);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].subject, "Hi Mira");
  const c1 = await T(() => Contact.findById(yes.id).lean());
  assert.ok(c1.ownerId, "owner assigned");
  assert.equal(await T(() => Activity.countDocuments({ type: "task", contactId: yes.id })), 1);
  // the delay is a persisted job with a future runAt
  const waitJob = await Job.findOne({ type: "automation.step", status: "queued", "payload.index": 4 });
  assert.ok(waitJob && waitJob.runAt > new Date(Date.now() + 50 * 60_000), "runAt is in MongoDB, about an hour away");
  assert.equal(await drain(), 0, "nothing runs before the delay is over");
  await due(); await settle();
  const done = (await runsOf(a.id))[0];
  assert.equal(done.status, "completed");
  assert.equal(done.log.length, 6);
  const c2 = await T(() => Contact.findById(yes.id).lean());
  assert.equal(c2.lifecycleStage, "mql");
  assert.equal(c2.customFields.score_note, "followed up");
  const detail = await j(await call("GET", `/automations/runs/${done._id}`));
  assert.equal(detail.data.log.length, 6);
  const list = (await j(await call("GET", "/automations"))).data.find((x) => x.id === a.id);
  assert.equal(list.runs.completed, 1);
});

test("the same event processed twice (job retry) starts one run and sends one email", async () => {
  await reset();
  const a = await mkAuto({ name: "Dup guard", trigger: { type: "contact_created", config: {} }, steps: [{ id: "m", kind: "action", type: "send_email", subject: "Welcome", bodyHtml: "<p>hi</p>" }] });
  sent.length = 0;
  const c = await mkContact({ email: "dup@x.io" });
  const payload = { contactId: c.id, eventId: "evt-dup-1", tenantId: tid };
  await T(() => handleTrigger({ event: "contact.created", payload }));
  await T(() => handleTrigger({ event: "contact.created", payload }));
  await settle();
  const mine = (await runsOf(a.id)).filter((r) => r.trigger.eventId === "evt-dup-1");
  assert.equal(mine.length, 1);
  await T(() => runSteps({ runId: String(mine[0]._id), index: 0 })); // a stale duplicate job
  assert.equal(await T(() => EmailMessage.countDocuments({ dedupeKey: `run:${mine[0]._id}:m` })), 1, "one email for this run despite repeated processing");
});

test("a failing step retries and, when it finally works, does not repeat earlier steps; exhausted retries mark the run failed", async () => {
  await reset();
  const a = await mkAuto({ name: "Retry flow", trigger: { type: "inbound_event", config: { eventType: "signup" } }, steps: [
    { id: "t", kind: "action", type: "create_task", title: "Welcome call", dueInDays: 1, assignee: "none" },
    { id: "m", kind: "action", type: "send_email", subject: "Retry mail", bodyHtml: "<p>x</p>" },
  ] });
  const c = await mkContact({ email: "retry@x.io" });
  sent.length = 0; failMail = 2;
  await call("POST", "/contacts/" + c.id + "/notes", { body: "n" });
  await T(() => import("../src/modules/events/event.service.js").then((m) => m.trackEvent({ type: "signup", contact: { email: "retry@x.io" }, properties: { plan: "pro" } }, { actor: { id: "k", name: "k", kind: "api_key" } })));
  await runsReady(a.id);
  await settle();
  let run = (await runsOf(a.id))[0];
  assert.notEqual(run.status, "completed");
  assert.equal(run.log.at(-1).status, "error");
  await due(); await settle(); // second failure
  await due(); await settle(); // succeeds
  run = (await runsOf(a.id))[0];
  assert.equal(run.status, "completed");
  assert.equal(sent.length, 1);
  assert.equal(await T(() => Activity.countDocuments({ title: "Welcome call" })), 1, "the task from step 1 was not created again");
  assert.equal(await T(() => EmailMessage.countDocuments({ subject: "Retry mail" })), 1);
  assert.deepEqual(run.log.filter((l) => l.status === "error").length, 2);

  failMail = 99; sent.length = 0;
  const c2 = await mkContact({ email: "doomed@x.io" });
  await T(() => import("../src/modules/events/event.service.js").then((m) => m.trackEvent({ type: "signup", contact: { email: "doomed@x.io" } }, { actor: { id: "k", name: "k", kind: "api_key" } })));
  await runsReady(a.id, 2);
  for (let i = 0; i < 8; i++) { await due(); await settle(); }
  const failed = (await runsOf(a.id)).find((r) => String(r.contactId) === c2.id);
  assert.equal(failed.status, "failed");
  assert.match(failed.reason, /Step 2 failed/);
  failMail = 0; void c2;
});

test("conditions inside a flow stop the run when they are not met", async () => {
  await reset();
  const a = await mkAuto({ name: "Gate", trigger: { type: "contact_created", config: {} }, steps: [
    { id: "g", kind: "condition", type: "condition", rules: { op: "and", rules: [{ field: "tags", operator: "has", value: "vip" }] } },
    { id: "t", kind: "action", type: "add_tag", tag: "passed-gate" },
  ] });
  await mkContact({ email: "novip@x.io" }); await mkContact({ email: "vip@x.io", tags: ["vip"] });
  await runsReady(a.id, 2);
  await settle();
  const runs = await runsOf(a.id);
  assert.deepEqual(runs.map((r) => r.status).sort(), ["completed", "stopped"]);
  assert.equal((await T(() => Contact.findOne({ email: "vip@x.io" }).lean())).tags.includes("passed-gate"), true);
  assert.equal((await T(() => Contact.findOne({ email: "novip@x.io" }).lean())).tags.includes("passed-gate"), false);
});

test("email actions respect unsubscribe and consent; call_webhook posts the run with an idempotency key", async () => {
  await reset();
  const a = await mkAuto({ name: "Mail+hook", trigger: { type: "tag_added", config: { tag: "go" } }, steps: [
    { id: "m", kind: "action", type: "send_email", subject: "Promo", bodyHtml: "<p>buy</p>", marketing: true },
    { id: "w", kind: "action", type: "call_webhook", url: `http://127.0.0.1:${recv.address().port}/x` },
  ] });
  sent.length = 0; hits.length = 0;
  const { addTags } = await import("../src/modules/contacts/contact.service.js");
  const sys = { actor: { id: "t", name: "t", kind: "system" } };
  await T(async () => { for (const [e, extra] of [["ok@x.io", {}], ["nocons@x.io", { consent: { marketing: false } }], ["unsub@x.io", { unsubscribed: true }]]) { await mkContact({ email: e, ...extra }); await addTags({ email: e }, ["go"], sys); } });
  await runsReady(a.id, 3);
  await settle();
  assert.deepEqual(sent.filter((m) => m.subject === "Promo").map((m) => m.to), ["ok@x.io"]);
  const runs = await runsOf(a.id);
  assert.ok(runs.every((r) => r.status === "completed"));
  assert.equal(runs.filter((r) => r.log[0].status === "skipped").length, 2);
  assert.equal(hits.length, 3);
  assert.ok(hits[0].headers["idempotency-key"].startsWith("run:"));
  assert.equal(hits[0].body.automation.name, "Mail+hook");
});

test("automations cannot trigger each other forever (depth guard)", async () => {
  await reset();
  await mkAuto({ name: "Ping", trigger: { type: "tag_added", config: { tag: "ping" } }, steps: [{ id: "a", kind: "action", type: "add_tag", tag: "pong" }] });
  await mkAuto({ name: "Pong", trigger: { type: "tag_added", config: { tag: "pong" } }, steps: [{ id: "a", kind: "action", type: "remove_tag", tag: "ping" }, { id: "b", kind: "action", type: "add_tag", tag: "ping" }] });
  const c = await mkContact({ email: "loop@x.io" });
  const { addTags } = await import("../src/modules/contacts/contact.service.js");
  await T(() => addTags({ email: "loop@x.io" }, ["ping"], { actor: { id: "t", name: "t", kind: "system" } }));
  for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 60)); await settle(); }
  const total = await T(() => AutomationRun.countDocuments({ contactId: c.id, "trigger.type": "tag_added" }));
  assert.ok(total >= 2 && total <= 4, `loop stopped after ${total} runs`);
});

test("scheduler: no-activity trigger fires once per quiet period; rotting deals and reminders notify once", async () => {
  await reset();
  const a = await mkAuto({ name: "Quiet 30", trigger: { type: "no_activity", config: { days: 30 } }, reentryDays: 60, steps: [{ id: "t", kind: "action", type: "add_tag", tag: "quiet" }] });
  const old = await mkContact({ email: "old@x.io" }); const fresh = await mkContact({ email: "fresh@x.io" });
  await T(() => Contact.updateOne({ _id: old.id }, { lastActivityAt: new Date(Date.now() - 45 * 86400000) }));
  await tick(); await settle();
  await tick(); await settle(); // second pass must not re-run
  const runs = await runsOf(a.id);
  assert.equal(runs.length, 1);
  assert.equal(String(runs[0].contactId), old.id);
  assert.ok((await T(() => Contact.findById(old.id).lean())).tags.includes("quiet"));
  assert.ok(!(await T(() => Contact.findById(fresh.id).lean())).tags.includes("quiet"));

  const notes = []; const on = (e) => notes.push(e); bus.on("notification", on); const rot = []; const onr = (e) => rot.push(e); bus.on("deal.rotting", onr);
  const owner = await T(() => User.findOne().lean());
  const pipe = (await j(await call("GET", "/deals/pipelines"))).data[0];
  const deal = (await j(await call("POST", "/deals", { title: "Stale", pipelineId: pipe.id, ownerId: String(owner._id) }))).data;
  await T(() => Deal.updateOne({ _id: deal.id }, { stageEnteredAt: new Date(Date.now() - 30 * 86400000) }));
  const task = (await j(await call("POST", "/activities", { type: "task", title: "Ring bell", dueAt: new Date(Date.now() + 86400000).toISOString(), remindAt: new Date(Date.now() - 1000).toISOString(), assigneeId: String(owner._id) }))).data;
  await tick(); await tick();
  bus.off("notification", on); bus.off("deal.rotting", onr);
  assert.equal(rot.length, 1);
  assert.equal(notes.filter((n) => n.kind === "deal_rotting").length, 1);
  assert.equal(notes.filter((n) => n.kind === "reminder").length, 1);
  assert.equal(notes.find((n) => n.kind === "reminder").activityId, task.id);
});

test("presets install switched off; turning off or deleting an automation stops its waiting runs; manual run works", async () => {
  await reset();
  const presets = (await j(await call("GET", "/automations/presets"))).data;
  assert.ok(presets.length >= 5 && presets.find((p) => p.key === "win_back"));
  const inst = (await j(await call("POST", "/automations/presets/win_back"))).data;
  assert.equal(inst.active, false);
  assert.equal(inst.trigger.config.days, 90);
  assert.equal((await call("POST", "/automations/presets/nope")).status, 404);
  assert.equal((await call("POST", `/automations/${inst.id}/run`, { contactId: "0".repeat(24) })).status, 409, "must be on to run");

  const a = await mkAuto({ name: "Waiter", trigger: { type: "contact_created", config: {} }, steps: [{ id: "w", kind: "delay", type: "delay", minutes: 120 }, { id: "t", kind: "action", type: "add_tag", tag: "late" }] });
  const c = await mkContact({ email: "wait@x.io" });
  await runsReady(a.id); await settle();
  assert.equal((await runsOf(a.id))[0].status, "waiting");
  assert.equal((await call("PATCH", `/automations/${a.id}`, { active: false })).status, 200);
  await due(); await settle();
  assert.equal((await runsOf(a.id))[0].status, "stopped");
  assert.ok(!(await T(() => Contact.findById(c.id).lean())).tags.includes("late"));

  const b = await mkAuto({ name: "Manual", trigger: { type: "contact_created", config: {} }, steps: [{ id: "t", kind: "action", type: "add_tag", tag: "manual" }] });
  const man = await call("POST", `/automations/${b.id}/run`, { contactId: c.id });
  assert.equal(man.status, 202);
  await settle();
  assert.ok((await T(() => Contact.findById(c.id).lean())).tags.includes("manual"));
  const rs = await j(await call("GET", `/automations/${b.id}/runs?status=completed`));
  assert.ok(rs.data.length >= 1);
  assert.equal((await call("DELETE", `/automations/${b.id}`)).status, 204);
});

test("RBAC and isolation: agents cannot create automations; another tenant cannot see runs", async () => {
  await reset();
  const { signSession } = await import("../src/modules/auth/user.auth.js");
  const agent = await T(() => User.create({ email: "ag@auto.io", name: "Agent Smith", role: "agent" }));
  const ah = { Authorization: `Bearer ${signSession(agent)}` };
  const post = await fetch(`${root}/api/crm/automations`, { method: "POST", headers: { "Content-Type": "application/json", ...ah }, body: JSON.stringify({ name: "x", trigger: { type: "contact_created", config: {} }, steps: [{ id: "a", kind: "action", type: "add_tag", tag: "t" }] }) });
  assert.equal(post.status, 403);
  assert.equal((await fetch(`${root}/api/crm/automations`, { headers: ah })).status, 200);
  const reg = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: "Spy", name: "Sid", email: "s@spy.io", password: "supersecret1" }) });
  const sh = { Cookie: reg.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  assert.deepEqual((await (await fetch(`${root}/api/crm/automations`, { headers: sh })).json()).data, []);
  const anyRun = await T(() => AutomationRun.findOne().lean());
  assert.equal((await fetch(`${root}/api/crm/automations/runs/${anyRun._id}`, { headers: sh })).status, 404);
});
void emit; void Automation; void startRun;
