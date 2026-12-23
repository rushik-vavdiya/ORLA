import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { io as connect } from "socket.io-client";
import { startDb, stopDb } from "./helpers.js";
import { env } from "../src/config/env.js";
import app from "../src/app.js";
import "../src/modules/index.js";
import { attachSocket, closeSocket } from "../src/realtime/socket.js";
import { User } from "../src/modules/users/user.model.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { signSession } from "../src/modules/auth/user.auth.js";
import { emit } from "../src/utils/bus.js";
import { Notification } from "../src/modules/notifications/notification.model.js";

let server, root, A, B, sockets = [];
const j = (r) => r.json();
const reg = async (w, e) => { const r = await fetch(`${root}/api/crm/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspace: w, name: "Owner " + w, email: e, password: "supersecret1" }) }); const b = await j(r); return { tid: b.data.tenant.id, cookie: r.headers.get("set-cookie").split(";")[0], token: signSession({ _id: b.data.id, tenantId: b.data.tenant.id }), uid: b.data.id }; };
const ui = (t, method, path, body) => fetch(`${root}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", Cookie: t.cookie, Origin: env.clientUrl }, body: body ? JSON.stringify(body) : undefined });
const sock = (auth, extra = {}) => { const s = connect(root, { auth, transports: ["websocket"], reconnection: false, ...extra }); sockets.push(s); return s; };
const once = (s, ev, ms = 3000) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error(`no ${ev}`)), ms); s.once(ev, (v) => { clearTimeout(t); res(v); }); });
const never = (s, ev, ms = 300) => new Promise((res, rej) => { const f = () => rej(new Error(`got ${ev}`)); s.once(ev, f); setTimeout(() => { s.off(ev, f); res(); }, ms); });

before(async () => {
  await startDb();
  server = http.createServer(app);
  attachSocket(server);
  await new Promise((r) => server.listen(0, r));
  root = `http://127.0.0.1:${server.address().port}`;
  A = await reg("Alpha", "a@alpha.io"); B = await reg("Beta", "b@beta.io");
});
after(async () => { sockets.forEach((s) => s.close()); await closeSocket(); server.close(); await stopDb(); });

test("sockets need a valid session; a cookie works like a token", async () => {
  for (const auth of [{}, { token: "garbage" }]) {
    const s = sock(auth); const err = await once(s, "connect_error"); assert.equal(err.message, "unauthorized");
  }
  const c = sock({}, { extraHeaders: { cookie: A.cookie } });
  const ready = await once(c, "ready");
  assert.equal(ready.user.id, A.uid);
});

test("an API-created contact arrives live in its own tenant only, with ids and no personal data", async () => {
  const a = sock({ token: A.token }), b = sock({ token: B.token });
  await Promise.all([once(a, "ready"), once(b, "ready")]);
  const key = (await j(await ui(A, "POST", "/keys", { name: "k", scopes: ["contacts:write"] }))).key;
  const got = once(a, "event"), none = never(b, "event");
  const r = await fetch(`${root}/api/crm/v1/contacts/upsert`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ email: "live@secret.io", firstName: "Lively" }) });
  assert.equal(r.status, 201);
  const ev = await got; await none;
  assert.equal(ev.name, "contact.created"); assert.ok(ev.contactId);
  assert.ok(!JSON.stringify(ev).includes("live@secret.io") && !JSON.stringify(ev).includes("Lively"));
  assert.equal(ev.tenantId, undefined);
});

test("notifications are stored, pushed to the right user only, listed, and marked read", async () => {
  const other = await runWithTenant(A.tid, () => User.create({ email: "second@alpha.io", name: "Second User", role: "agent" }));
  const me = sock({ token: A.token }), them = sock({ token: signSession(other) });
  await Promise.all([once(me, "ready"), once(them, "ready")]);
  const push = once(me, "notification"), quiet = never(them, "notification");
  emit("notification", A.tid, { userId: A.uid, kind: "mention", title: "You were mentioned", contactId: "a".repeat(24), evil: "<script>" });
  const n = await push; await quiet;
  assert.equal(n.title, "You were mentioned"); assert.equal(n.refs.contactId, "a".repeat(24)); assert.equal(n.read, false); assert.equal(n.refs.evil, undefined);
  const list = await j(await ui(A, "GET", "/notifications"));
  assert.equal(list.unread, 1); assert.equal(list.data[0].id, n.id);
  const bList = await j(await ui(B, "GET", "/notifications")); assert.deepEqual(bList.data, []);
  assert.equal((await ui(B, "POST", "/notifications/read", { ids: [n.id] })).status, 200);
  assert.equal((await j(await ui(A, "GET", "/notifications"))).unread, 1, "another user cannot mark mine read");
  assert.equal((await j(await ui(A, "POST", "/notifications/read", { ids: [n.id] }))).data.unread, 0);
  assert.equal((await ui(A, "POST", "/notifications/read", {})).status, 422);
  assert.equal(await runWithTenant(A.tid, () => Notification.countDocuments({ userId: A.uid })), 1);
});

test("presence lists who is online and what record they view; leaving updates it; bad views are ignored", async () => {
  sockets.splice(0).forEach((s) => s.close()); // earlier tests left sockets of the same users connected
  await new Promise((r) => setTimeout(r, 200));
  const a = sock({ token: A.token });
  const ready = await once(a, "ready");
  assert.ok(ready.presence.some((p) => p.id === A.uid));
  const second = await runWithTenant(A.tid, () => User.findOne({ email: "second@alpha.io" }).lean());
  const s2 = sock({ token: signSession(second) });
  await once(s2, "ready");
  const seen = new Promise((res) => a.on("presence", (list) => { if (list.find((p) => p.id === String(second._id))?.viewing.length) res(list); }));
  s2.emit("presence:view", { entity: "contact", id: "b".repeat(24) });
  s2.emit("presence:view", { entity: "../etc", id: "x" }); s2.emit("presence:view", "junk");
  const list = await seen;
  const mine = list.find((p) => p.id === String(second._id));
  assert.deepEqual(mine.viewing, [{ entity: "contact", id: "b".repeat(24) }]);
  const bSock = sock({ token: B.token }); const bReady = await once(bSock, "ready");
  assert.ok(!bReady.presence.some((p) => p.id === String(second._id)), "other tenants see nobody of ours");
  const gone = new Promise((res) => a.on("presence", (l) => { if (!l.find((p) => p.id === String(second._id))) res(true); }));
  s2.close();
  assert.equal(await gone, true);
});
