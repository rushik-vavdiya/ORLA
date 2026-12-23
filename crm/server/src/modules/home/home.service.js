import { ApiKey } from "../apikeys/apiKey.model.js";
import { Contact } from "../contacts/contact.model.js";
import { Order, Cart } from "../orders/order.models.js";
import { Deal } from "../deals/deal.model.js";
import { Activity } from "../activities/activity.model.js";
import { Ticket } from "../tickets/ticket.models.js";
import { Segment } from "../segments/segment.model.js";
import { Campaign } from "../campaigns/campaign.model.js";
import { Automation } from "../automations/automation.models.js";
import { User } from "../users/user.model.js";
import { Webhook } from "../webhooks/webhook.models.js";
import { getMailer } from "../emails/transport.js";
import { rottingDeals } from "../deals/deal.service.js";

const DAY = 86_400_000;
const now = () => new Date();

/**
 * Everything the home page needs to explain itself: a short setup checklist with live done-flags,
 * and the things that need a person today, each with a count and a place to fix it.
 */
export async function homeOverview() {
  const [keys, contacts, orders, segments, sentCampaigns, activeAutomations, team, hooks, mailer, deals] = await Promise.all([
    ApiKey.countDocuments({ revokedAt: null }),
    Contact.countDocuments(),
    Order.countDocuments(),
    Segment.countDocuments(),
    Campaign.countDocuments({ status: { $in: ["sent", "sending", "scheduled"] } }),
    Automation.countDocuments({ active: true }),
    User.countDocuments({ active: true }),
    Webhook.countDocuments({ active: true }),
    getMailer(),
    Deal.countDocuments(),
  ]);

  const setup = [
    { key: "connect", title: "Connect your store", body: "Create an API key and paste it into your website so customers and orders arrive on their own.", done: keys > 0 && orders > 0, to: "/docs", cta: "Open the guide" },
    { key: "contacts", title: "Bring in your customers", body: "Import a CSV, or let your store send them. You need contacts before anything else is useful.", done: contacts >= 10, to: "/contacts", cta: "Go to contacts" },
    { key: "pipeline", title: "Track a deal", body: "Add the sales you are working on so you can see what is likely to close.", done: deals > 0, to: "/deals", cta: "Open deals" },
    { key: "segment", title: "Group your customers", body: "Segments such as VIPs or people who went quiet update themselves. Campaigns use them.", done: segments > 0, to: "/segments", cta: "Create a segment" },
    { key: "email", title: "Set up email sending", body: mailer.mode === "capture" ? "Right now emails are only recorded, not delivered. Add your SMTP details to send for real." : "Email is ready to send.", done: mailer.mode !== "capture", to: "/settings/email", cta: "Email settings" },
    { key: "campaign", title: "Send your first campaign", body: "Write one email, pick a segment, and send or schedule it.", done: sentCampaigns > 0, to: "/campaigns", cta: "New campaign" },
    { key: "automation", title: "Switch on an automation", body: "A welcome email or an abandoned-cart reminder that runs by itself.", done: activeAutomations > 0, to: "/automations", cta: "Open automations" },
    { key: "team", title: "Invite your team", body: "Give teammates a login and a role, so work can be assigned.", done: team > 1, to: "/settings/team", cta: "Invite someone" },
  ];

  const t = now();
  const [abandonedAgg, overdue, tickets, unassigned, breached, quiet, hotLeads, rotting, noEmailConsent] = await Promise.all([
    Cart.aggregate([{ $match: { status: "abandoned" } }, { $group: { _id: null, n: { $sum: 1 }, value: { $sum: "$total" } } }]),
    Activity.countDocuments({ type: "task", doneAt: null, dueAt: { $lt: t } }),
    Ticket.countDocuments({ status: { $in: ["open", "pending"] } }),
    Ticket.countDocuments({ status: "open", assigneeId: null }),
    Ticket.countDocuments({ status: { $in: ["open", "pending"] }, $or: [{ "breached.firstResponse": true }, { "breached.resolution": true }] }),
    Contact.countDocuments({ orderCount: { $gte: 1 }, lastOrderAt: { $lt: new Date(t - 60 * DAY) }, unsubscribed: { $ne: true } }),
    Contact.countDocuments({ leadScore: { $gte: 70 }, lifecycleStage: { $in: ["lead", "mql", "sql"] }, $or: [{ lastActivityAt: { $lt: new Date(t - 7 * DAY) } }, { lastActivityAt: null }] }),
    rottingDeals({}, 100).catch(() => []),
    Contact.countDocuments({ "consent.marketing": { $ne: true }, orderCount: { $gte: 1 } }),
  ]);
  const ab = abandonedAgg[0] ?? { n: 0, value: 0 };
  void hooks;

  const attention = [
    { key: "tickets-sla", tone: "bad", count: breached, title: "Tickets past their deadline", body: "Customers are waiting longer than your SLA allows. Answer these first.", to: "/tickets", cta: "Open tickets" },
    { key: "tasks", tone: "warn", count: overdue, title: "Overdue tasks", body: "Follow-ups you planned but have not done yet.", to: "/tasks", cta: "See tasks" },
    { key: "carts", tone: "money", count: ab.n, value: ab.value, title: "Abandoned carts", body: "Shoppers who added items and left. A reminder email often brings them back.", to: "/commerce", cta: "Recover them" },
    { key: "deals", tone: "warn", count: rotting.length, value: rotting.reduce((s, d) => s + (d.value || 0), 0), title: "Deals going cold", body: "No movement for longer than the pipeline allows. Call or move them on.", to: "/deals", cta: "Open pipeline" },
    { key: "unassigned", tone: "info", count: unassigned, title: "Unassigned tickets", body: "Nobody owns these yet.", to: "/tickets", cta: "Assign them" },
    { key: "hot", tone: "money", count: hotLeads, title: "Hot leads nobody has contacted", body: "High lead score, but no activity in a week.", to: "/contacts?lifecycleStage=lead", cta: "Reach out" },
    { key: "quiet", tone: "info", count: quiet, title: "Customers who went quiet", body: "Bought before, nothing in 60 days. A win-back email is the usual answer.", to: "/segments", cta: "See the segment" },
    { key: "consent", tone: "info", count: noEmailConsent, title: "Customers you cannot email", body: "They have not agreed to marketing. Ask at checkout or by a sign-up form.", to: "/contacts", cta: "Review" },
  ].filter((a) => a.count > 0);

  return { setup, setupDone: setup.filter((s) => s.done).length, attention, counts: { tickets } };
}

/** Likely duplicates: same phone, or same full name in the same city. Each group lists the candidates, oldest first. */
export async function findDuplicates(limit = 30) {
  const digits = { $replaceAll: { input: { $replaceAll: { input: { $ifNull: ["$phone", ""] }, find: " ", replacement: "" } }, find: "-", replacement: "" } };
  const groups = [
    ...(await Contact.aggregate([{ $match: { phone: { $nin: [null, ""] } } }, { $addFields: { k: digits } }, { $match: { k: { $regex: /^\+?\d{8,15}$/ } } }, { $group: { _id: "$k", ids: { $push: "$_id" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $limit: limit }])).map((g) => ({ reason: "Same phone number", ids: g.ids })),
    ...(await Contact.aggregate([{ $match: { firstName: { $nin: [null, ""] }, lastName: { $nin: [null, ""] }, city: { $nin: [null, ""] } } }, { $group: { _id: { f: { $toLower: "$firstName" }, l: { $toLower: "$lastName" }, c: { $toLower: "$city" } }, ids: { $push: "$_id" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $limit: limit }])).map((g) => ({ reason: "Same name and city", ids: g.ids })),
  ];
  const seen = new Set(), out = [];
  for (const g of groups) {
    const key = g.ids.map(String).sort().join();
    if (seen.has(key)) continue;
    seen.add(key);
    const contacts = await Contact.find({ _id: { $in: g.ids } }).select("email firstName lastName phone city orderCount lifetimeValue createdAt").sort({ createdAt: 1 }).lean();
    out.push({ reason: g.reason, contacts: contacts.map((c) => ({ id: String(c._id), email: c.email, name: [c.firstName, c.lastName].filter(Boolean).join(" "), phone: c.phone, city: c.city, orders: c.orderCount ?? 0, lifetimeValue: c.lifetimeValue ?? 0, createdAt: c.createdAt })) });
  }
  return out.slice(0, limit);
}
