import { Job } from "./job.model.js";
import { runWithTenant, currentTenantId } from "../utils/tenantContext.js";
import { logger } from "../config/logger.js";

const handlers = new Map();
/** Registers the function that runs jobs of a type. It runs inside the job's tenant context. */
export const registerHandler = (type, fn) => handlers.set(type, fn);

/**
 * Adds a job. With a dedupeKey the call is idempotent: the second call returns the first job.
 * @param {string} type
 * @param {object} payload
 * @param {{runAt?:Date, dedupeKey?:string, maxAttempts?:number, tenantId?:string}} [o]
 */
export async function enqueue(type, payload = {}, { runAt = new Date(), dedupeKey, maxAttempts = 5, tenantId = currentTenantId() } = {}) {
  if (!tenantId) throw new Error("enqueue needs a tenant");
  try {
    return await Job.create({ tenantId, type, payload, runAt, dedupeKey, maxAttempts });
  } catch (e) {
    if (e.code === 11000 && dedupeKey) return Job.findOne({ tenantId, dedupeKey });
    throw e;
  }
}

export const backoffMs = (attempt) => Math.min(30_000 * 2 ** (attempt - 1), 6 * 3600_000);
const LOCK_MS = 5 * 60_000;

/** Atomically claims one due job (also re-claims jobs whose worker died: expired lock). */
export function claimNext(now = new Date()) {
  return Job.findOneAndUpdate(
    { $or: [{ status: "queued", runAt: { $lte: now } }, { status: "running", lockedUntil: { $lt: now } }] },
    { $set: { status: "running", lockedUntil: new Date(now.getTime() + LOCK_MS) }, $inc: { attempts: 1 } },
    { sort: { runAt: 1 }, returnDocument: "after" }
  );
}

/** Runs one claimed job. Failure schedules a retry with exponential backoff, then dead-letters. */
export async function runJob(job) {
  const handler = handlers.get(job.type);
  try {
    if (!handler) throw new Error(`No handler for job type "${job.type}"`);
    await runWithTenant(job.tenantId, () => handler(job.payload, job));
    await Job.updateOne({ _id: job._id }, { $set: { status: "done", finishedAt: new Date() }, $unset: { lockedUntil: "", lastError: "" } });
    return "done";
  } catch (err) {
    const dead = job.attempts >= job.maxAttempts;
    logger.warn({ jobId: String(job._id), type: job.type, attempt: job.attempts, err: err.message }, dead ? "job dead-lettered" : "job failed, will retry");
    await Job.updateOne({ _id: job._id }, { $set: dead ? { status: "dead", finishedAt: new Date(), lastError: err.message } : { status: "queued", runAt: new Date(Date.now() + backoffMs(job.attempts)), lastError: err.message }, $unset: { lockedUntil: "" } });
    return dead ? "dead" : "retry";
  }
}

/** Processes due jobs until none are left or `max` ran. @returns {Promise<number>} jobs processed */
export async function drain(max = 100) {
  let n = 0;
  while (n < max) {
    const job = await claimNext();
    if (!job) break;
    await runJob(job);
    n++;
  }
  return n;
}

let timer = null;
let busy = false;
/** Starts the polling worker. Safe to call once per process. */
export function startWorker({ intervalMs = 1000 } = {}) {
  if (timer) return;
  timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await drain(50); } catch (e) { logger.error({ err: e }, "worker tick failed"); } finally { busy = false; }
  }, intervalMs);
  timer.unref?.();
}
export async function stopWorker() {
  if (timer) clearInterval(timer);
  timer = null;
  while (busy) await new Promise((r) => setTimeout(r, 25));
}
