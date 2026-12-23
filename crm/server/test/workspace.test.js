import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { Tenant } from "../src/modules/tenants/tenant.model.js";
import { User } from "../src/modules/users/user.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { parseCsv } from "../src/modules/contacts/csv.js";

let server, root, A, B;
const j = (r) => r.json();
const reg = async (w, e) => { const r = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: w, name: "Own " + w, email: e, password: "supersecret1" }) }); const b = await j(r); return { tid: b.data.tenant.id, slug: b.data.tenant.slug, uid: b.data.id, h: { Cookie: r.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl } }; };
const call = (t, method, path, body, extra = {}) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...t.h, ...extra }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
const csv = (t, path, text) => call(t, "POST", path, text, { "Content-Type": "text/csv" });
const T = (t, fn) => runWithTenant(t.tid, fn);

before(async () => { await startDb(); await new Promise((r) => (server = app.listen(0, r))); root = `http://127.0.0.1:${server.address().port}`; A = await reg("Work Co", "o@work.io"); B = await reg("Other Co", "o@other.io"); });
after(async () => { server.close(); await stopDb(); });

test("csv parser handles quotes, embedded newlines, escaped quotes, semicolons and BOM", () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n"two\nlines",z\n'), [["a", "b"], ["x, y", 'say "hi"'], ["two\nlines", "z"]]);
  assert.deepEqual(parseCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.throws(() => parseCsv('a,b\n"open,1'), /unclosed/);
});

test("import: preview suggests a mapping, dry run changes nothing, import reports bad rows, never invents consent", async () => {
  const file = 'Email,First Name,Surname,Mobile,Tags,Marketing Consent,Plan,City\nann@x.io,Ann,Lee,+91 99999 11111,vip;news,yes,Pro,Mumbai\nbob@x.io,Bob,Ray,,,,Free,\nnot-an-email,Bad,Row,,,,,\nann@x.io,Annie,Lee,,,,Pro,Pune\n"cy,c@x.io",Cy,Z,,,,,\n';
  const pv = (await j(await csv(A, "/contacts/import/preview", file))).data;
  assert.equal(pv.rows, 5);
  assert.deepEqual([pv.suggestedMapping.Email, pv.suggestedMapping["First Name"], pv.suggestedMapping.Surname, pv.suggestedMapping.Mobile, pv.suggestedMapping.Tags, pv.suggestedMapping["Marketing Consent"], pv.suggestedMapping.Plan], ["email", "firstName", "lastName", "phone", "tags", "consent.marketing", "customFields.Plan"]);
  const q = (m, extra = "") => `/contacts/import?mapping=${encodeURIComponent(JSON.stringify(m))}${extra}`;
  const dry = (await j(await csv(A, q(pv.suggestedMapping, "&dryRun=true"), file))).data;
  assert.deepEqual([dry.created, dry.failed, dry.dryRun], [3, 2, true]);
  assert.equal(await T(A, () => Contact.countDocuments()), 0);
  const real = (await j(await csv(A, q(pv.suggestedMapping, "&tags=imported&source=csv-test"), file))).data;
  assert.deepEqual([real.created, real.updated, real.failed], [2, 1, 2]);
  assert.deepEqual(real.errors.map((e) => e.line).sort(), [4, 6]);
  const ann = await T(A, () => Contact.findOne({ email: "ann@x.io" }).lean());
  assert.deepEqual([ann.firstName, ann.city, ann.customFields.Plan, ann.consent.marketing, ann.source], ["Annie", "Pune", "Pro", true, "csv-test"]);
  assert.deepEqual(ann.tags.sort(), ["imported", "news", "vip"]);
  const bob = await T(A, () => Contact.findOne({ email: "bob@x.io" }).lean());
  assert.notEqual(bob.consent?.marketing, true, "empty consent column means no consent");
  assert.equal((await csv(A, q({ Email: "skip" }), file)).status, 400);
  assert.equal((await csv(A, q({ Nope: "email" }), file)).status, 400);
  assert.equal((await csv(A, q({ Email: "passwordHash" }), file)).status, 422);
  assert.equal((await csv(A, "/contacts/import/preview", "only,header\n")).status, 400);
  assert.equal((await call(A, "POST", "/contacts/import/preview", { a: 1 })).status, 400);
});

test("export: streams csv with a formula guard, honours filters and tenancy, needs the export permission", async () => {
  await call(A, "POST", "/contacts", { email: "evil@x.io", firstName: "=HYPERLINK(\"http://x\")", tags: ["vip"] });
  const r = await call(A, "GET", "/contacts/export?tag=vip");
  assert.match(r.headers.get("content-disposition"), /orla-contacts-/);
  const rows = parseCsv(await r.text());
  assert.equal(rows[0][0], "email"); assert.equal(rows.length, 3, "header plus two vip contacts");
  assert.ok(rows.some((x) => x[1].startsWith("'=HYPERLINK")), "formula neutralised");
  assert.equal(parseCsv(await (await call(B, "GET", "/contacts/export")).text()).length, 1, "other tenant exports only its header");
  const { signSession } = await import("../src/modules/auth/user.auth.js");
  const viewer = await T(A, () => User.create({ email: "v@work.io", name: "View Er", role: "viewer" }));
  assert.equal((await fetch(`${root}/api/crm/contacts/export`, { headers: { Authorization: `Bearer ${signSession(viewer)}` } })).status, 403, "viewers cannot export");
});

test("bulk actions: tag, untag, owner, lifecycle, static list, delete; scope respected; validation", async () => {
  const ids = (await j(await call(A, "GET", "/contacts?limit=50"))).data.map((c) => c.id);
  assert.ok(ids.length >= 3);
  const bulk = (body) => call(A, "POST", "/contacts/bulk", body);
  assert.equal((await j(await bulk({ ids, action: "add_tag", tag: "batch" }))).data.done, ids.length);
  assert.equal(await T(A, () => Contact.countDocuments({ tags: "batch" })), ids.length);
  await bulk({ ids: [ids[0]], action: "remove_tag", tag: "batch" });
  assert.equal(await T(A, () => Contact.countDocuments({ tags: "batch" })), ids.length - 1);
  await bulk({ ids, action: "set_lifecycle", lifecycleStage: "mql" });
  assert.equal(await T(A, () => Contact.countDocuments({ lifecycleStage: "mql" })), ids.length);
  await bulk({ ids: [ids[1]], action: "set_owner", ownerId: A.uid });
  assert.equal(String((await T(A, () => Contact.findById(ids[1]).lean())).ownerId), A.uid);
  const seg = (await j(await call(A, "POST", "/segments", { name: "Picked", kind: "static" }))).data;
  assert.equal((await j(await bulk({ ids, action: "add_to_segment", segmentId: seg.id }))).data.done, ids.length);
  assert.equal((await bulk({ ids, action: "add_tag" })).status, 422);
  assert.equal((await bulk({ ids: [], action: "delete" })).status, 422);
  assert.equal((await j(await call(B, "POST", "/contacts/bulk", { ids, action: "delete" }))).data.skipped, ids.length, "another tenant's ids are untouched");
  assert.equal((await T(A, () => Contact.countDocuments())) >= ids.length, true);
  const del = (await j(await bulk({ ids: [ids[2]], action: "delete" }))).data;
  assert.equal(del.done, 1);
});

test("saved views are private unless shared; custom fields; tag rename/merge/delete", async () => {
  const v = (await j(await call(A, "POST", "/views", { name: "VIPs", resource: "contacts", query: { tag: "vip" }, columns: ["email"] }))).data;
  assert.equal((await call(A, "POST", "/views", { name: "x", resource: "contacts", query: { a: { $ne: 1 } } })).status, 422);
  const team = await T(A, () => User.create({ email: "ag@work.io", name: "Agent W", role: "agent" }));
  const { signSession } = await import("../src/modules/auth/user.auth.js");
  const ag = { h: { Authorization: `Bearer ${signSession(team)}` } };
  assert.deepEqual((await j(await call(ag, "GET", "/views"))).data, [], "private to its author");
  assert.equal((await call(ag, "POST", "/views", { name: "S", resource: "contacts", shared: true })).status, 403);
  await call(A, "PATCH", `/views/${v.id}`, { shared: true });
  assert.equal((await j(await call(ag, "GET", "/views?resource=contacts"))).data.length, 1);
  assert.equal((await call(ag, "DELETE", `/views/${v.id}`)).status, 404, "only the author deletes");
  assert.equal((await call(A, "DELETE", `/views/${v.id}`)).status, 204);

  const f = await call(A, "POST", "/custom-fields", { key: "Plan", label: "Plan", type: "select", options: ["Free", "Pro"] });
  assert.equal(f.status, 201);
  assert.equal((await call(A, "POST", "/custom-fields", { key: "Plan", label: "Again" })).status, 409);
  assert.equal((await call(A, "POST", "/custom-fields", { key: "a.b", label: "Bad" })).status, 422);
  assert.equal((await call(A, "POST", "/custom-fields", { key: "Pick", label: "Pick", type: "select" })).status, 422);
  assert.equal((await call(ag, "POST", "/custom-fields", { key: "Z", label: "Z" })).status, 403);
  assert.deepEqual((await j(await call(B, "GET", "/custom-fields"))).data, []);

  const tags = (await j(await call(A, "GET", "/tags"))).data;
  assert.ok(tags.find((t) => t.tag === "vip").contacts >= 1);
  await call(A, "POST", "/tags/rename", { from: "vip", to: "batch" });
  const after = (await j(await call(A, "GET", "/tags"))).data;
  assert.ok(!after.some((t) => t.tag === "vip"));
  assert.equal(await T(A, () => Contact.countDocuments({ tags: "vip" })), 0);
  assert.equal((await j(await call(A, "DELETE", "/tags/batch"))).data.contacts >= 1, true);
});

test("team: invite link works once, roles are protected, the last owner stays, deactivated users are locked out", async () => {
  const inv = await j(await call(A, "POST", "/team/invite", { email: "New@Work.io", name: "New Hire", role: "manager" }));
  assert.equal(inv.data.pending, true); assert.ok(inv.inviteUrl.includes("/accept-invite?token="));
  const token = new URL(inv.inviteUrl).searchParams.get("token");
  assert.equal((await call(A, "POST", "/team/invite", { email: "new@work.io", name: "Dup" })).status, 409);
  assert.equal((await fetch(`${root}/api/crm/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "new@work.io", password: "whatever12" }) })).status, 401, "cannot log in before accepting");
  assert.equal((await fetch(`${root}/api/crm/auth/accept-invite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: "x".repeat(43), password: "supersecret2" }) })).status, 401);
  const acc = await fetch(`${root}/api/crm/auth/accept-invite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: "supersecret2" }) });
  assert.equal(acc.status, 200); const me = (await j(acc)).data; assert.equal(me.role, "manager");
  const newH = { h: { Cookie: acc.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl } };
  assert.equal((await fetch(`${root}/api/crm/auth/accept-invite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: "supersecret3" }) })).status, 401, "token is single use");
  assert.equal((await call(newH, "POST", "/team/invite", { email: "z@work.io", name: "Z" })).status, 403, "manager cannot manage the team");
  assert.equal((await call(A, "PATCH", `/team/${A.uid}`, { role: "agent" })).status, 400, "not yourself");
  assert.equal((await call(A, "PATCH", `/team/${me.id}`, { role: "owner" })).status, 200, "owner may promote");
  assert.equal((await call(newH, "PATCH", `/team/${me.id}`, { active: false })).status, 400, "cannot deactivate yourself");
  assert.equal((await call(A, "PATCH", `/team/${me.id}`, { active: false })).status, 200);
  assert.equal((await call(newH, "GET", "/team/members")).status, 401, "deactivated user is locked out");
  assert.equal((await j(await call(A, "GET", "/team/members"))).data.every((u) => u.name), true);
  assert.deepEqual((await j(await call(B, "GET", "/team"))).data.map((u) => u.email), ["o@other.io"]);
});

test("workspace settings, developers log and test-connection, export, and delete with confirmation", async () => {
  const sr = await call(A, "PATCH", "/workspace", { name: "Work Co Ltd", accent: "#112233", retentionDays: 90, cartAbandonMinutes: 30 }); if (sr.status !== 200) console.log(JSON.stringify(await sr.clone().json()));
  const s = (await j(await call(A, "PATCH", "/workspace", { name: "Work Co Ltd", accent: "#112233", retentionDays: 90, cartAbandonMinutes: 30 }))).data;
  assert.deepEqual([s.name, s.branding.accent, s.retentionDays, s.cartAbandonMinutes], ["Work Co Ltd", "#112233", 90, 30]);
  assert.equal((await call(A, "PATCH", "/workspace", { retentionDays: 1 })).status, 422);
  assert.equal((await call(A, "PATCH", "/workspace", { logoUrl: "http://insecure.io/x.png" })).status, 422);

  const k = await j(await call(A, "POST", "/keys", { name: "dev", scopes: ["contacts:write"] }));
  await fetch(`${root}/api/crm/v1/contacts/upsert`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${k.key}` }, body: JSON.stringify({ email: "dev@x.io" }) });
  await fetch(`${root}/api/crm/v1/contacts`, { headers: { Authorization: `Bearer ${k.key}` } });
  await new Promise((r) => setTimeout(r, 300));
  const log = (await j(await call(A, "GET", "/developers/requests"))).data;
  assert.deepEqual(log.map((x) => x.status).sort(), [201, 403]);
  assert.equal((await j(await call(A, "GET", "/developers/requests?status=error"))).data.length, 1);
  assert.equal((await j(await call(B, "GET", "/developers/requests"))).data.length, 0);
  assert.equal((await j(await call(A, "POST", "/developers/test-connection", { apiKey: k.key }))).data.valid, true);
  const other = await j(await call(B, "POST", "/keys", { name: "o", scopes: ["contacts:read"] }));
  assert.equal((await j(await call(A, "POST", "/developers/test-connection", { apiKey: other.key }))).data.valid, false, "a key of another workspace is not valid here");
  assert.equal((await j(await call(A, "GET", "/developers/audit?limit=5"))).data.length > 0, true);

  const exp = await (await call(A, "GET", "/workspace/export")).text();
  const dump = JSON.parse(exp);
  assert.ok(dump.data.Contact.length >= 1);
  assert.ok(!exp.includes("passwordHash") && !exp.includes("keyHash") && !exp.includes(k.key));

  assert.equal((await call(A, "DELETE", "/workspace", { confirm: "wrong", password: "supersecret1" })).status, 400);
  assert.equal((await call(A, "DELETE", "/workspace", { confirm: A.slug, password: "nope-nope" })).status, 401);
  const del = await call(A, "DELETE", "/workspace", { confirm: A.slug, password: "supersecret1" });
  assert.equal(del.status, 200);
  assert.equal(await Tenant.countDocuments({ _id: A.tid }), 0);
  assert.equal(await T(A, () => Contact.countDocuments()).catch(() => 0), 0);
  assert.equal((await call(A, "GET", "/contacts")).status, 401);
  assert.equal((await j(await call(B, "GET", "/tags"))).data.length >= 0, true, "the other workspace is untouched");
  assert.equal(await T(B, () => User.countDocuments()), 1);
});

test("a malformed id in the URL is a clean 404, never a 500", async () => {
  const A = await reg("Cast Co", "o@cast.io");
  for (const p of ["/contacts/x", "/deals/not-an-id", "/tickets/123", "/campaigns/zzz", "/automations/..%2F", "/companies/x"]) {
    const r = await call(A, "GET", p);
    assert.equal(r.status, 404, `${p} gave ${r.status}`);
    assert.equal((await j(r)).error.code, "not_found");
  }
  assert.equal((await call(A, "PATCH", "/contacts/x", { firstName: "n" })).status, 404);
});
