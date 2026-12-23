import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";

/**
 * In-process event bus. Services emit domain events ("contact.created", "deal.stage_changed" ...);
 * webhooks, automations and sockets subscribe. Every event carries tenantId and a unique eventId
 * (used for idempotency downstream).
 */
export const bus = new EventEmitter();
bus.setMaxListeners(50);

/** Emits without ever throwing into the caller. */
export function emit(name, tenantId, payload = {}) {
  try {
    const full = { eventId: randomUUID(), ...payload, tenantId: String(tenantId) };
    bus.emit(name, full);
    bus.emit("*", name, full);
  } catch { /* listeners must not break writes */ }
}
