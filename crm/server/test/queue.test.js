import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, stopDb, oid } from "./helpers.js";
import { Job } from "../src/jobs/job.model.js";
import { enqueue, registerHandler, drain, claimNext, backoffMs, runJob } from "../src/jobs/queue.js";
import { currentTenantId } from "../src/utils/tenantContext.js";

const T = oid();
before(async () => { await startDb(); await Job.init(); });
after(stopDb);

test("enqueue is idempotent per dedupeKey", async () => {
  const a = await enqueue("t.noop", {}, { tenantId: T, dedupeKey: "same" });
  const b = await enqueue("t.noop", {}, { tenantId: T, dedupeKey: "same" });
  assert.equal(String(a._id), String(b._id));
  assert.equal(await Job.countDocuments({ dedupeKey: "same" }), 1);
  await enqueue("t.noop", {}, { tenantId: oid(), dedupeKey: "same" }); // other tenant may reuse the key
  assert.equal(await Job.countDocuments({ dedupeKey: "same" }), 2);
  await Job.deleteMany({});
});

test("future runAt is not claimed until due; handler runs inside the tenant context", async () => {
  const seen = [];
  registerHandler("t.ctx", (p) => seen.push({ p, tenant: currentTenantId() }));
  await enqueue("t.ctx", { n: 1 }, { tenantId: T, runAt: new Date(Date.now() + 3_600_000) });
  assert.equal(await drain(), 0);
  await Job.updateMany({}, { runAt: new Date(Date.now() - 1000) });
  assert.equal(await drain(), 1);
  assert.deepEqual(seen, [{ p: { n: 1 }, tenant: String(T) }]);
  assert.equal((await Job.findOne({ type: "t.ctx" })).status, "done");
  await Job.deleteMany({});
});

test("a job is claimed by exactly one worker even when claimed concurrently", async () => {
  await enqueue("t.one", {}, { tenantId: T });
  const claims = await Promise.all(Array.from({ length: 8 }, () => claimNext()));
  assert.equal(claims.filter(Boolean).length, 1);
  await Job.deleteMany({});
});

test("failures retry with exponential backoff, then dead-letter after maxAttempts", async () => {
  registerHandler("t.fail", () => { throw new Error("boom"); });
  await enqueue("t.fail", {}, { tenantId: T, maxAttempts: 3 });
  const outcomes = [];
  for (let i = 0; i < 3; i++) {
    await Job.updateMany({ status: "queued" }, { runAt: new Date(Date.now() - 1000) });
    const job = await claimNext();
    const before = Date.now();
    outcomes.push(await runJob(job));
    const after = await Job.findById(job._id);
    if (i === 0) assert.ok(after.runAt - before >= backoffMs(1) - 1000);
    assert.equal(after.lastError, "boom");
  }
  assert.deepEqual(outcomes, ["retry", "retry", "dead"]);
  const dead = await Job.findOne({ type: "t.fail" });
  assert.equal(dead.status, "dead");
  assert.equal(await claimNext(), null);
  assert.ok(backoffMs(2) === 2 * backoffMs(1) && backoffMs(30) <= 6 * 3600_000);
  await Job.deleteMany({});
});

test("a crashed worker's job is re-claimed after its lock expires; unknown types retry then die", async () => {
  await enqueue("t.crash", {}, { tenantId: T });
  const first = await claimNext();
  assert.equal(first.status, "running");
  assert.equal(await claimNext(), null);
  const later = await claimNext(new Date(Date.now() + 10 * 60_000));
  assert.equal(String(later._id), String(first._id));
  assert.equal(later.attempts, 2);
  await Job.deleteMany({});
  await enqueue("t.unregistered", {}, { tenantId: T, maxAttempts: 1 });
  assert.equal(await runJob(await claimNext()), "dead");
});
