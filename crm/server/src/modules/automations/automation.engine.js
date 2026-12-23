import { Automation, AutomationRun } from "./automation.models.js";
import { Contact } from "../contacts/contact.model.js";
import { ACTIONS } from "./actions.js";
import { TRIGGERS, typesForEvent } from "./triggers.js";
import { compileFilter } from "../segments/segment.query.js";
import { enqueue, registerHandler } from "../../jobs/queue.js";
import { emit } from "../../utils/bus.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { NotFoundError } from "../../utils/errors.js";

const MAX_DEPTH = 3;
const DAY = 86_400_000;
const tid = () => currentTenantId();
const TERMINAL = ["completed", "stopped", "failed"];

/** Does the contact match a segment-style filter? Evaluated by MongoDB, never in JS. */
export const matches = async (filter, contactId) => !!(await Contact.exists({ _id: contactId, ...compileFilter(filter) }));

/**
 * Starts a run for one contact. Idempotent: the dedupeKey (automation + event) is unique, so the
 * same event can never start the same automation twice, even if the trigger job is retried.
 * @returns {Promise<object|null>} the run, or null when skipped (conditions, re-entry window, duplicate)
 */
export async function startRun(automation, { contactId, eventName, eventId, payload = {}, manual = false }) {
  const contact = await Contact.findOne({ _id: contactId, mergedInto: null }).select("_id").lean();
  if (!contact) return null;
  if (!manual && automation.conditions?.rules?.length && !(await matches(automation.conditions, contactId))) return null;
  if (!manual && automation.reentryDays > 0 && (await AutomationRun.exists({ automationId: automation._id, contactId, startedAt: { $gte: new Date(Date.now() - automation.reentryDays * DAY) } }))) return null;
  let run;
  try {
    run = await AutomationRun.create({
      automationId: automation._id, automationName: automation.name, contactId, dedupeKey: `${automation._id}:${eventId}`,
      trigger: { type: manual ? "manual" : automation.trigger.type, event: eventName, eventId, depth: payload.depth ?? 0, payload: JSON.parse(JSON.stringify(payload, (k, v) => (["tenantId", "eventId"].includes(k) ? undefined : v))) },
    });
  } catch (e) {
    if (e.code === 11000) return null;
    throw e;
  }
  await enqueue("automation.step", { runId: String(run._id), index: 0 }, { dedupeKey: `run:${run._id}:0`, maxAttempts: 6 });
  return run;
}

/** Job handler: a bus event arrived. Starts every matching active automation. */
export async function handleTrigger({ event, payload }) {
  if (!payload.contactId || (payload.depth ?? 0) >= MAX_DEPTH) return;
  const autos = await Automation.find({ active: true, "trigger.type": { $in: typesForEvent(event) } }).lean();
  for (const a of autos) {
    if (!TRIGGERS[a.trigger.type].match(a.trigger.config ?? {}, payload)) continue;
    await startRun(a, { contactId: payload.contactId, eventName: event, eventId: payload.eventId, payload });
  }
}

async function finish(run, status, reason) {
  await AutomationRun.updateOne({ _id: run._id }, { $set: { status, reason, finishedAt: new Date() } });
  if (status === "completed") emit("automation.run_completed", tid(), { runId: String(run._id), automationId: String(run.automationId), contactId: String(run.contactId) });
}

const entry = (index, step, status, note, extra = {}) => ({ index, stepId: step.id, kind: step.kind, type: step.type, status, note, at: new Date(), ...extra });

/**
 * Job handler: executes steps from `index` until a delay, a failed condition or the end.
 * Safe to run twice: a step already logged is not executed again, and the cursor is advanced with a
 * compare-and-set so two workers cannot both move the run forward.
 */
export async function runSteps({ runId, index }, job) {
  const run = await AutomationRun.findById(runId);
  if (!run || TERMINAL.includes(run.status)) return;
  const automation = await Automation.findById(run.automationId);
  if (!automation || !automation.active) return finish(run, "stopped", "Automation was deleted or turned off");

  // A delay's follow-up job may be picked up before the delay step itself was recorded (crash window)
  let cursor = run.cursor;
  if (cursor === index - 1 && automation.steps[cursor]?.kind === "delay") {
    await AutomationRun.updateOne({ _id: runId, cursor }, { $push: { log: entry(cursor, automation.steps[cursor], "ok", "waited") }, $set: { cursor: index, status: "running" } });
    cursor = index;
  }
  // A retry after partial progress carries its original index but the run is already further along:
  // resume from the cursor. A job for a past index while the run is waiting is a stale duplicate: ignore it.
  if (cursor !== index && !(run.status === "running" && cursor > index)) return;
  const start = cursor;

  const contact = await Contact.findOne({ _id: run.contactId, mergedInto: null });
  if (!contact) return finish(run, "stopped", "Contact no longer exists");
  await AutomationRun.updateOne({ _id: runId }, { $set: { status: "running" } });

  for (let i = start; i < automation.steps.length; i++) {
    const step = automation.steps[i];
    const done = run.log.find((l) => l.index === i && l.status !== "error");
    let result;
    if (done) result = { note: done.note, replay: true };
    else {
      try {
        if (step.kind === "delay") result = { note: `wait ${step.minutes} min` };
        else if (step.kind === "condition") result = (await matches(step.rules, contact._id)) ? { note: "condition met" } : { note: "condition not met", stop: true };
        else result = await ACTIONS[step.type](step, { run, automation, contact, key: `run:${run._id}:${step.id}` });
      } catch (err) {
        const giveUp = job && job.attempts >= job.maxAttempts;
        await AutomationRun.updateOne({ _id: runId }, { $push: { log: entry(i, step, "error", String(err.message).slice(0, 300)) }, ...(giveUp && { $set: { status: "failed", reason: `Step ${i + 1} failed: ${err.message}`.slice(0, 300), finishedAt: new Date() } }) });
        if (giveUp) return;
        throw err; // queue retries with backoff
      }
    }
    const status = result.note?.startsWith("skipped") ? "skipped" : "ok";
    if (step.kind === "delay") {
      const runAt = new Date(Date.now() + step.minutes * 60_000);
      await enqueue("automation.step", { runId: String(runId), index: i + 1 }, { runAt, dedupeKey: `run:${runId}:${i + 1}`, maxAttempts: 6 });
      await AutomationRun.updateOne({ _id: runId, cursor: i }, { $push: { log: entry(i, step, "ok", result.note, { resumeAt: runAt }) }, $set: { cursor: i + 1, status: "waiting" } });
      return;
    }
    const advanced = await AutomationRun.findOneAndUpdate({ _id: runId, cursor: i }, { ...(done ? {} : { $push: { log: entry(i, step, status, result.note) } }), $set: { cursor: i + 1 } });
    if (!advanced) return; // another worker got here first
    if (result.stop) return finish(run, "stopped", result.note);
  }
  await finish(run, "completed");
}

registerHandler("automation.trigger", handleTrigger);
registerHandler("automation.step", runSteps);

/** Cancels a run that is waiting or running. */
export async function cancelRun(runId) {
  const run = await AutomationRun.findOneAndUpdate({ _id: runId, status: { $in: ["running", "waiting"] } }, { $set: { status: "stopped", reason: "Cancelled manually", finishedAt: new Date() } }, { returnDocument: "after" }).lean();
  if (!run) throw new NotFoundError("No active run with this id");
  return run;
}
