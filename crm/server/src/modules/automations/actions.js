import { Contact } from "../contacts/contact.model.js";
import { User } from "../users/user.model.js";
import { Activity } from "../activities/activity.model.js";
import { EmailTemplate } from "../emails/email.models.js";
import { Automation } from "./automation.models.js";
import { sendEmail, contactVars } from "../emails/email.service.js";
import { updateContact } from "../contacts/contact.service.js";
import { createActivity } from "../activities/activity.service.js";
import { patchContactSchema } from "../contacts/contact.validation.js";
import { safeFetch } from "../../utils/ssrf.js";
import { render } from "../../utils/template.js";
import { emit } from "../../utils/bus.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { presentContact } from "../contacts/contact.present.js";

/**
 * Automation actions. Each receives (step, { run, automation, contact, key }) where `key` is a stable
 * per-run-per-step idempotency key. A step may execute more than once (retry after a crash), so every
 * action either uses that key or is naturally idempotent.
 * Returns { note?, stop? }.
 */
const actorFor = (a) => ({ id: "automation", name: `Automation: ${a.name}`, kind: "system" });
const vars = (contact, run) => ({ ...contactVars(contact), trigger: run.trigger?.payload ?? {} });

export const ACTIONS = {
  async send_email(step, { run, automation, contact, key }) {
    if (!contact.email) return { note: "skipped: contact has no email" };
    const marketing = step.marketing !== false;
    if (marketing && (contact.unsubscribed || !contact.consent?.marketing)) return { note: "skipped: contact is unsubscribed or has not given marketing consent" };
    let { subject, bodyHtml } = step;
    if (step.templateId) {
      const t = await EmailTemplate.findById(step.templateId).lean();
      if (!t) throw new Error("Email template no longer exists");
      ({ subject, bodyHtml } = t);
    }
    const msg = await sendEmail({ contact, subject, bodyHtml, templateId: step.templateId, kind: "automation", marketing, dedupeKey: key, extraVars: { trigger: run.trigger?.payload ?? {} } });
    if (msg.status === "failed") throw new Error(`Email failed: ${msg.error}`);
    return { note: `sent "${msg.subject}"` };
  },

  async create_task(step, { run, automation, contact, key }) {
    const assigneeId = step.assignee === "owner" ? contact.ownerId : step.assignee === "none" ? undefined : step.assignee;
    try {
      await createActivity({ type: "task", title: render(step.title, vars(contact, run)).slice(0, 200), contactId: contact._id, assigneeId, dueAt: new Date(Date.now() + (step.dueInDays ?? 1) * 86_400_000), idempotencyKey: key }, { actor: actorFor(automation), source: "automation" });
    } catch (e) { if (e.code !== 11000) throw e; }
    return { note: `task "${step.title}"` };
  },

  async change_stage(step, { automation, contact }) {
    if (contact.lifecycleStage === step.stage) return { note: `already ${step.stage}` };
    await updateContact(contact._id, { lifecycleStage: step.stage }, { actor: actorFor(automation) });
    return { note: `lifecycle stage -> ${step.stage}` };
  },

  async add_tag(step, { run, contact }) {
    if (contact.tags?.includes(step.tag)) return { note: `already tagged ${step.tag}` };
    await Contact.updateOne({ _id: contact._id }, { $addToSet: { tags: step.tag } });
    // depth guards against automations that trigger each other forever
    emit("contact.tag_added", currentTenantId(), { contactId: String(contact._id), tag: step.tag, depth: (run.trigger?.depth ?? 0) + 1 });
    return { note: `added tag ${step.tag}` };
  },

  async remove_tag(step, { contact }) {
    await Contact.updateOne({ _id: contact._id }, { $pull: { tags: step.tag } });
    return { note: `removed tag ${step.tag}` };
  },

  async update_field(step, { automation, contact }) {
    const patch = step.field.startsWith("customFields.") ? { customFields: { [step.field.slice(13)]: step.value } } : { [step.field]: step.value };
    const parsed = patchContactSchema.safeParse(patch);
    if (!parsed.success) throw new Error(`Invalid value for ${step.field}: ${parsed.error.issues[0].message}`);
    await updateContact(contact._id, parsed.data, { actor: actorFor(automation) });
    return { note: `set ${step.field}` };
  },

  async assign_owner(step, { automation, contact }) {
    let ownerId = step.owner;
    if (step.owner === "round_robin") {
      const users = await User.find({ active: true, role: { $in: ["owner", "admin", "manager", "agent"] } }).sort({ _id: 1 }).select("_id").lean();
      if (!users.length) return { note: "skipped: no users to assign" };
      const before = await Automation.findOneAndUpdate({ _id: automation._id }, { $inc: { rrCursor: 1 } }, { returnDocument: "before" }).lean();
      ownerId = users[(before?.rrCursor ?? 0) % users.length]._id;
    } else if (!(await User.exists({ _id: ownerId, active: true }))) throw new Error("Owner user not found");
    await updateContact(contact._id, { ownerId: String(ownerId) }, { actor: actorFor(automation) });
    return { note: `owner set` };
  },

  async call_webhook(step, { run, automation, contact, key }) {
    const body = JSON.stringify({ automation: { id: String(automation._id), name: automation.name }, runId: String(run._id), contact: presentContact(contact), trigger: run.trigger });
    const res = await safeFetch(step.url, { method: "POST", body, headers: { "Content-Type": "application/json", "Idempotency-Key": key, "User-Agent": "OrlaCRM-Automation/1" } });
    await res.text().catch(() => "");
    if (res.status < 200 || res.status >= 300) throw new Error(`Webhook answered ${res.status}`);
    return { note: `called webhook (${res.status})` };
  },

  async notify(step, { run, contact }) {
    const userId = step.to === "owner" ? contact.ownerId : step.to;
    if (!userId) return { note: "skipped: contact has no owner" };
    emit("notification", currentTenantId(), { userId: String(userId), kind: "automation", title: render(step.message, vars(contact, run)), contactId: String(contact._id) });
    return { note: "notified" };
  },
};
void Activity;
