import { bus } from "../../utils/bus.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { Automation } from "./automation.models.js";
import { TRIGGER_EVENTS } from "./triggers.js";
import { enqueue } from "../../jobs/queue.js";
import { logger } from "../../config/logger.js";

let attached = false;
/**
 * Bus events that can trigger automations are written to the durable queue, so a crash right after
 * the event cannot lose it. The queue job is deduplicated by the event id.
 */
export function attachAutomationSubscriber() {
  if (attached) return;
  attached = true;
  bus.on("*", (name, payload) => {
    if (!TRIGGER_EVENTS.includes(name)) return;
    runWithTenant(payload.tenantId, async () => {
      if (!(await Automation.exists({ active: true }))) return;
      await enqueue("automation.trigger", { event: name, payload }, { dedupeKey: `trig:${payload.eventId}`, maxAttempts: 5 });
    }).catch((err) => logger.error({ err: err.message, name }, "automation enqueue failed"));
  });
}
