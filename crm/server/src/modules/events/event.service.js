import { Activity } from "../activities/activity.model.js";
import { Contact } from "../contacts/contact.model.js";
import { upsertContact } from "../contacts/contact.service.js";
import { emit } from "../../utils/bus.js";
import { currentTenantId } from "../../utils/tenantContext.js";

/**
 * Records a custom event on a contact's timeline. The contact is created if unknown.
 * Idempotent when an idempotencyKey is given: a replay returns the first result and writes nothing.
 * @returns {Promise<{activity:object, contactId:string, replayed:boolean}>}
 */
export async function trackEvent(input, ctx) {
  if (ctx.idempotencyKey) {
    const prior = await Activity.findOne({ idempotencyKey: ctx.idempotencyKey }).lean();
    if (prior) return { activity: prior, contactId: String(prior.contactId), replayed: true };
  }
  const { contact } = await upsertContact({ ...contact_ref(input), ...(input.traits || {}) }, { ...ctx, source: "api" });
  const occurredAt = input.occurredAt ?? new Date();
  let activity;
  try {
    activity = await Activity.create({
      type: "event", contactId: contact._id, title: input.type, data: { type: input.type, properties: input.properties },
      occurredAt, source: ctx.actor?.kind === "api_key" ? "api" : "ui", idempotencyKey: ctx.idempotencyKey,
    });
  } catch (e) {
    if (e.code === 11000 && ctx.idempotencyKey) {
      const prior = await Activity.findOne({ idempotencyKey: ctx.idempotencyKey }).lean();
      return { activity: prior, contactId: String(prior.contactId), replayed: true };
    }
    throw e;
  }
  await Contact.updateOne({ _id: contact._id, $or: [{ lastActivityAt: { $lt: occurredAt } }, { lastActivityAt: null }] }, { $set: { lastActivityAt: occurredAt } });
  emit("event.received", currentTenantId(), { contactId: String(contact._id), type: input.type, properties: input.properties, activityId: String(activity._id) });
  return { activity: activity.toObject(), contactId: String(contact._id), replayed: false };
}

const contact_ref = (input) => ({ email: input.contact.email, externalId: input.contact.externalId });
