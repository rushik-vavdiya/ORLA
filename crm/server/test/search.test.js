import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { User } from "../src/modules/users/user.model.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { signSession } from "../src/modules/auth/user.auth.js";

let server, root, h, tid, owner;
const j = (r) => r.json();
const ui = (path, headers = h, method = "GET", body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
const reg = async (w, e) => { const r = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: w, name: "Own " + w, email: e, password: "supersecret1" }) }); return [r, await j(r)]; };

before(async () => {
  await startDb();
  await new Promise((r) => (server = app.listen(0, r)));
  root = `http://127.0.0.1:${server.address().port}`;
  const [r, b] = await reg("Find Co", "o@find.io"); tid = b.data.tenant.id; owner = b.data.id;
  h = { Cookie: r.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  for (const c of [{ email: "priya@x.io", firstName: "Priya", lastName: "Nair" }, { email: "pranav@x.io", firstName: "Pranav", lastName: "Rao" }]) await ui("/contacts", h, "POST", c);
  await ui("/companies", h, "POST", { name: "Priya Textiles" });
  const pipe = (await j(await ui("/deals/pipelines"))).data[0];
  await ui("/deals", h, "POST", { title: "Priya renewal", pipelineId: pipe.id });
  await ui("/tickets", h, "POST", { subject: "Priya cannot log in" });
});
after(async () => { server.close(); await stopDb(); });

test("search finds contacts, companies, deals and tickets, by name, full name, email and ticket number", async () => {
  const d = (await j(await ui("/search?q=pri"))).data;
  assert.deepEqual([d.contacts.length, d.companies.length, d.deals.length, d.tickets.length], [1, 1, 1, 1]);
  assert.equal(d.contacts[0].url.startsWith("/contacts/"), true);
  assert.equal((await j(await ui("/search?q=Priya%20Nair"))).data.contacts[0].subtitle, "priya@x.io");
  assert.equal((await j(await ui("/search?q=pranav@"))).data.contacts.length, 1);
  assert.equal((await j(await ui("/search?q=%231"))).data.tickets[0].title.startsWith("#1"), true);
  assert.equal((await j(await ui("/search?q=.*"))).data.contacts.length, 0, "regex characters are escaped");
  assert.equal((await ui("/search?q=")).status, 422);
  assert.equal((await ui("/search?q=a", {})).status, 401);
});

test("search respects tenancy and record scope", async () => {
  const [r2] = await reg("Other Co", "o@other.io");
  const h2 = { Cookie: r2.headers.get("set-cookie").split(";")[0], Origin: env.clientUrl };
  const o = (await j(await ui("/search?q=pri", h2))).data;
  assert.deepEqual([o.contacts.length, o.deals.length, o.tickets.length], [0, 0, 0]);
  const agent = await runWithTenant(tid, () => User.create({ email: "ag@find.io", name: "Agent F", role: "agent" }));
  const ah = { Authorization: `Bearer ${signSession(agent)}` };
  assert.equal((await j(await ui("/search?q=pri", ah))).data.contacts.length, 0, "agents only find contacts they own");
  await runWithTenant(tid, () => Contact.updateOne({ email: "priya@x.io" }, { ownerId: agent._id }));
  assert.equal((await j(await ui("/search?q=pri", ah))).data.contacts.length, 1);
  void owner;
});
