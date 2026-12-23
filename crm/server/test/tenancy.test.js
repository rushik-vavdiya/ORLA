import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb, oid } from "./helpers.js";
import { runWithTenant } from "../src/utils/tenantContext.js";
import { Contact } from "../src/modules/contacts/contact.model.js";
import { AuditLog } from "../src/modules/audit/auditLog.model.js";
import { createCrudService } from "../src/modules/crud.service.js";

const A = oid(), B = oid();
before(startDb);
after(stopDb);

test("tenant A cannot read tenant B (find, findOne, count, aggregate, update, delete)", async () => {
  const bContact = await runWithTenant(B, () => Contact.create({ email: "b@x.com", firstName: "Bee" }));
  await runWithTenant(A, () => Contact.create({ email: "a@x.com", firstName: "Ay" }));

  await runWithTenant(A, async () => {
    assert.deepEqual((await Contact.find().lean()).map((c) => c.email), ["a@x.com"]);
    assert.equal(await Contact.findById(bContact._id), null);
    assert.equal(await Contact.countDocuments(), 1);
    const agg = await Contact.aggregate([{ $group: { _id: null, n: { $sum: 1 } } }]);
    assert.equal(agg[0].n, 1);
    assert.equal((await Contact.updateMany({}, { $set: { city: "Hacked" } })).modifiedCount, 1);
    assert.equal((await Contact.deleteMany({})).deletedCount, 1);
  });
  const survivor = await runWithTenant(B, () => Contact.findById(bContact._id).lean());
  assert.equal(survivor.email, "b@x.com");
  assert.notEqual(survivor.city, "Hacked");
});

test("a query without tenant context throws", async () => {
  await assert.rejects(() => Contact.find(), /Tenant context missing/);
});

test("tenantId cannot be overwritten through an update or a body", async () => {
  await runWithTenant(A, async () => {
    const c = await Contact.create({ email: "own@x.com", tenantId: B });
    assert.equal(String(c.tenantId), String(B), "explicit create keeps given id");
  });
  await runWithTenant(B, async () => {
    const c = await Contact.create({ email: "m@x.com" });
    await Contact.updateOne({ _id: c._id }, { $set: { tenantId: A, city: "Pune" } });
    const again = await Contact.findById(c._id).lean();
    assert.equal(String(again.tenantId), String(B));
    assert.equal(again.city, "Pune");
  });
});

test("same email may exist in two tenants but not twice in one", async () => {
  await runWithTenant(A, () => Contact.create({ email: "dup@x.com" }));
  await runWithTenant(B, () => Contact.create({ email: "dup@x.com" }));
  await assert.rejects(() => runWithTenant(A, () => Contact.create({ email: "dup@x.com" })), /E11000/);
});

test("crud service audits updates with a before/after diff and respects RBAC", async () => {
  const svc = createCrudService(Contact, "contacts");
  const admin = { id: String(oid()), name: "Ana", role: "admin" };
  const viewer = { id: String(oid()), name: "Vik", role: "viewer" };
  await runWithTenant(A, async () => {
    const c = await svc.create(admin, { email: "audit@x.com", city: "Pune" });
    await svc.update(admin, c._id, { city: "Mumbai" });
    await svc.update(admin, c._id, { city: "Mumbai" }); // no change: no audit row
    const logs = await AuditLog.find({ entityId: String(c._id) }).sort({ createdAt: 1 }).lean();
    assert.deepEqual(logs.map((l) => l.action), ["create", "update"]);
    assert.deepEqual(logs[1].changes, [{ field: "city", from: "Pune", to: "Mumbai" }]);
    assert.equal(logs[1].actor.name, "Ana");
    await assert.rejects(() => svc.update(viewer, c._id, { city: "X" }), { status: 403 });
    await assert.rejects(() => svc.remove(viewer, c._id), { status: 403 });
  });
});
