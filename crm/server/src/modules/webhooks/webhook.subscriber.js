import { bus } from "../../utils/bus.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { Contact } from "../contacts/contact.model.js";
import { Deal } from "../deals/deal.model.js";
import { presentContact } from "../contacts/contact.present.js";
import { presentDeal } from "../deals/deal.service.js";
import { dispatch } from "./webhook.service.js";
import { WEBHOOK_EVENTS } from "./webhook.events.js";
import { Webhook } from "./webhook.models.js";
import { logger } from "../../config/logger.js";

/** Adds the resource itself to events that only carry ids, so receivers do not need a second call. */
async function enrich(name, p) {
  const { tenantId, eventId, ...rest } = p; // eslint-disable-line no-unused-vars
  const data = { ...rest };
  if (name.startsWith("contact.") && p.contactId && name !== "contact.deleted") {
    const c = await Contact.findById(p.contactId).lean();
    if (c) data.contact = presentContact(c);
  }
  if (name.startsWith("deal.") && p.dealId && name !== "deal.deleted") {
    const d = await Deal.findById(p.dealId).lean();
    if (d) data.deal = presentDeal(d);
  }
  return data;
}

let attached = false;
/** Turns bus events into queued webhook deliveries. Attached once per process. */
export function attachWebhookSubscriber() {
  if (attached) return;
  attached = true;
  bus.on("*", (name, payload) => {
    if (!WEBHOOK_EVENTS.includes(name)) return;
    runWithTenant(payload.tenantId, async () => {
      if (!(await Webhook.exists({ active: true, events: { $in: [name, "*"] } }))) return;
      await dispatch(name, await enrich(name, payload), payload.eventId);
    }).catch((err) => logger.error({ err: err.message, name }, "webhook dispatch failed"));
  });
}
