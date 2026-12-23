import { test } from "node:test";
import assert from "node:assert/strict";
import { can, scopeFilter, filterFields } from "../src/modules/rbac/rbac.js";

test("role permissions", () => {
  assert.ok(can("owner", "settings", "manage"));
  assert.ok(!can("viewer", "contacts", "write"));
  assert.ok(can("agent", "contacts", "write"));
  assert.ok(!can("agent", "contacts", "delete"));
  assert.ok(!can("agent", "settings", "read"));
  assert.ok(can("manager", "settings", "read") && !can("manager", "settings", "write"));
});

test("record scope: all / team / own", () => {
  assert.deepEqual(scopeFilter({ id: "u1", role: "admin" }, "deals"), {});
  assert.deepEqual(scopeFilter({ id: "u1", role: "agent" }, "deals"), { ownerId: "u1" });
  assert.deepEqual(scopeFilter({ id: "u1", role: "manager", teamUserIds: ["u2"] }, "deals"), { ownerId: { $in: ["u1", "u2"] } });
});

test("field rules hide fields per role without mutating input", () => {
  const doc = { email: "a@b.c", phone: "1", consent: { marketing: true, ip: "1.1.1.1" } };
  assert.equal(filterFields({ role: "viewer" }, "contacts", doc).phone, undefined);
  assert.equal(filterFields({ role: "agent" }, "contacts", doc).consent.ip, undefined);
  assert.equal(doc.phone, "1");
  assert.equal(filterFields({ role: "admin" }, "contacts", doc).phone, "1");
});
