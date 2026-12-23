/**
 * Fills an EXISTING workspace with realistic working data around its real contacts and orders:
 * city and phone for customers, tags, lead scores, wholesale companies and contacts, deals in every
 * stage, notes, calls, tasks, support tickets, abandoned carts, email templates, segments, campaigns
 * (two sent, one scheduled, two drafts), automations, saved views and notifications.
 *
 *   node --env-file-if-exists=../.env src/jobs/enrich.js --email owner@example.com [--force]
 *
 * It never deletes anything and never invents marketing consent. New people use the reserved
 * ".example" domain, so nothing can ever be delivered to a real address. Email stays in capture mode
 * unless SMTP is configured. Re-running stops unless --force is given (it would add a second set).
 */
import { connectDb, disconnectDb } from "../config/db.js";
import "../modules/index.js";
import { User } from "../modules/users/user.model.js";
import { Contact } from "../modules/contacts/contact.model.js";
import { Company } from "../modules/companies/company.model.js";
import { Deal } from "../modules/deals/deal.model.js";
import { Activity } from "../modules/activities/activity.model.js";
import { Order, Cart } from "../modules/orders/order.models.js";
import { Ticket } from "../modules/tickets/ticket.models.js";
import { EmailTemplate, EmailMessage } from "../modules/emails/email.models.js";
import { Campaign } from "../modules/campaigns/campaign.model.js";
import { Segment } from "../modules/segments/segment.model.js";
import { SavedView, CustomFieldDef } from "../modules/workspace/workspace.models.js";
import { Automation } from "../modules/automations/automation.models.js";
import { PRESETS } from "../modules/automations/presets.js";
import { upsertContact, addTags, addNote } from "../modules/contacts/contact.service.js";
import { upsertCart, sweepAbandonedCarts } from "../modules/orders/order.service.js";
import { createDeal, moveDeal } from "../modules/deals/deal.service.js";
import { listPipelines } from "../modules/deals/pipeline.service.js";
import { createActivity } from "../modules/activities/activity.service.js";
import { createTicket, reply, updateTicket } from "../modules/tickets/ticket.service.js";
import { createSegment } from "../modules/segments/segment.service.js";
import { createCampaign, startCampaign, runBatch } from "../modules/campaigns/campaign.service.js";
import { recordOpen, recordClick } from "../modules/emails/email.service.js";
import { computeRfm } from "../modules/ecommerce/ecommerce.service.js";
import { runWithTenant } from "../utils/tenantContext.js";
import { emit } from "../utils/bus.js";

const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : undefined; };
const EMAIL = (arg("--email") ?? "").toLowerCase();
const DAY = 86_400_000;
let state = 0x5eed1;
const rand = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (l) => l[Math.floor(rand() * l.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const chance = (p) => rand() < p;
const ago = (d) => new Date(Date.now() - d * DAY - int(0, 80_000_000) % DAY);
const inDays = (d) => new Date(Date.now() + d * DAY);

const CITIES = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Hyderabad", "Ahmedabad", "Jaipur", "Chennai", "Kolkata", "Surat", "Kochi", "Chandigarh"];
const WHOLESALE = [
  ["Studio Kala", "Meera", "Joshi", "Mumbai", "Boutique", "11-50"], ["Banyan Interiors", "Karan", "Malhotra", "Bengaluru", "Interior design", "11-50"],
  ["The Loom House", "Divya", "Nair", "Kochi", "Retail", "2-10"], ["Nila Boutique", "Rhea", "Kapadia", "Ahmedabad", "Boutique", "2-10"],
  ["Saffron & Co", "Imran", "Sheikh", "Hyderabad", "Hospitality", "51-200"], ["Kora Living", "Tanya", "Bhasin", "Delhi", "Retail", "11-50"],
  ["Maple Homes", "Vikram", "Rao", "Pune", "Interior design", "2-10"], ["Veda Stays", "Ananya", "Pillai", "Jaipur", "Hospitality", "51-200"],
];
const DEAL_TITLES = ["Boutique restock", "Festive gifting order", "Hotel linen refresh", "Showroom cushions", "Villa furnishing", "Resort bed sets", "Wedding trousseau order", "Corporate gifting", "Seasonal collection buy", "Retail partnership"];
const NOTES = ["Asked about wholesale pricing and minimum order quantity.", "Wants delivery before the festive week. Confirmed we can dispatch in 5 days.", "Loved the linen samples, comparing two colourways with the team.", "Requested the latest catalogue on WhatsApp. Sent.", "Happy with the last order, may reorder next month.", "Prefers evening calls after 6 pm.", "Asked whether we can add custom embroidery. Checking with the workshop.", "Needs a GST invoice for every order. Added to the account notes."];
const CALL_NOTES = ["Walked through the new collection. Interested in the cotton range.", "Left a voicemail, will try again tomorrow.", "Discussed payment terms. Asked for 30 days credit.", "Confirmed the sample parcel arrived and the quality is fine."];
const TASKS = ["Send sample swatches", "Follow up on the quote", "Confirm the delivery date", "Call about the restock", "Share the wholesale price list", "Check payment status", "Send the festive catalogue", "Ask for feedback on the last order"];
const TICKETS = [
  ["Where is my order?", "high", "Hi, I placed an order {n} a few days ago and the tracking has not moved since. Could you check where it is?", "Thank you for your patience. I have checked with the courier and your parcel is out for delivery today. I will confirm once it arrives."],
  ["Wrong size delivered", "normal", "The set I received is not the size I ordered ({n}). Can I exchange it?", "Sorry about that. We are arranging a pickup and will send the right size as soon as it reaches us."],
  ["Refund for a cancelled order", "urgent", "I cancelled order {n} but the money is not back yet. It has been a week.", "Your refund was issued on our side and usually takes 5 to 7 working days to show up. I have shared the reference number with you."],
  ["Colour looks different from the photo", "low", "The colour of the cushion covers in {n} is a little darker than on the website. Is that normal?", "Screens can differ slightly, but we are happy to replace it if you are not satisfied. Would you like us to arrange that?"],
  ["Need an invoice with GST number", "normal", "Please send a GST invoice for {n}. Our GSTIN is on the account.", "Done. The GST invoice for your order is attached to this ticket and has been emailed to you."],
  ["Loose thread on a cushion cover", "normal", "One of the covers from {n} has a loose thread at the seam. Photo attached.", "Thanks for the photo. We will send a replacement cover at no cost this week."],
  ["Change the delivery address", "high", "Can I change the delivery address for {n}? I will be at my office on Friday.", "Updated. The courier now has the new address and will deliver on Friday."],
  ["Bulk order discount for the festive season", "normal", "We would like to order 60 sets before the festive week. Is there a bulk discount?", "Yes, we offer tiered pricing from 25 sets. I will send you the price list today."],
];
const TEMPLATES = [
  ["Welcome", "Welcome to Orla, {{firstName|there}}", "<p>Hello {{firstName|there}},</p><p>Thank you for joining us. Our new collection of linen and cotton homeware is waiting for you.</p><p>Warmly,<br>The Orla team</p>"],
  ["Order follow-up", "How is your order, {{firstName|friend}}?", "<p>Hello {{firstName|there}},</p><p>We hope your order arrived well. If anything is not quite right, just reply to this email and we will fix it.</p>"],
  ["We miss you", "A note from Orla", "<p>Hello {{firstName|there}},</p><p>It has been a while since your last visit. Here is what is new, and a little thank-you inside.</p>"],
  ["Festive collection", "The festive edit is here, {{firstName|friend}}", "<p>Hello {{firstName|there}},</p><p>Hand-finished cushions, throws and table linen, ready to gift. Order by the 20th for delivery before the festival.</p>"],
  ["Wholesale enquiry reply", "Orla wholesale: prices and samples", "<p>Hello {{firstName|there}},</p><p>Thank you for your interest in wholesale. I have attached our price list. We can send samples this week.</p>"],
];

async function enrich(owner, tenantId) {
  const ctx = { actor: { id: String(owner._id), name: owner.name, kind: "user" }, requestId: "enrich", source: "seed" };
  const out = {};
  const me = { id: String(owner._id), name: owner.name };

  // ---- custom fields ----
  for (const d of [{ key: "Preferred channel", label: "Preferred channel", type: "select", options: ["Email", "WhatsApp", "Phone"] }, { key: "Wholesale tier", label: "Wholesale tier", type: "select", options: ["None", "Silver", "Gold"] }, { key: "Birthday month", label: "Birthday month", type: "text" }])
    if (!(await CustomFieldDef.exists({ key: d.key }))) await CustomFieldDef.create(d);

  // ---- real customers: city, phone, tags, score, join date ----
  const real = await Contact.find({ email: { $not: /example\.(com|in)$|\.example$/ } }).sort({ lifetimeValue: -1 }).lean();
  const byLtv = real.filter((c) => c.lifetimeValue > 0);
  const vipCut = Math.min(8, Math.ceil(byLtv.length * 0.2));
  for (const [i, c] of real.entries()) {
    const buyer = c.orderCount > 0;
    const vip = buyer && i < vipCut;
    const tags = [...(vip ? ["vip"] : []), ...(c.orderCount >= 2 ? ["repeat-buyer"] : []), ...(c.lifetimeValue >= 150_000 ? ["high-value"] : []), ...(buyer && chance(0.3) ? ["festive-shopper"] : []), ...(!buyer && chance(0.5) ? ["window-shopper"] : [])];
    await upsertContact({
      email: c.email, city: c.city ?? CITIES[i % CITIES.length], country: "India", phone: c.phone ?? `+91 9${int(100, 999)} ${int(10000, 99999)}`, ownerId: owner._id,
      leadScore: Math.max(5, Math.min(99, buyer ? 40 + Math.round(Math.log10(1 + c.lifetimeValue) * 9) + Math.min(c.orderCount * 3, 15) : int(8, 35))),
      customFields: { "Preferred channel": pick(["Email", "WhatsApp", "Phone"]), ...(chance(0.25) && { "Birthday month": pick(["January", "March", "May", "July", "September", "November"]) }) },
    }, ctx);
    if (tags.length) await addTags({ email: c.email }, tags, ctx);
    // The record is created when the first order happened (or a little earlier), not on the day it was imported.
    const first = c.firstOrderAt ? new Date(new Date(c.firstOrderAt).getTime() - int(0, 6) * DAY) : ago(int(5, 120));
    await Contact.updateOne({ _id: c._id }, { $set: { createdAt: first } }, { timestamps: false });
  }
  out.customers = real.length;

  // ---- wholesale companies and their buyers ----
  const companies = [], wsContacts = [];
  for (const [name, first, last, city, industry, size] of WHOLESALE) {
    const domain = `${name.toLowerCase().replace(/[^a-z]+/g, "")}.example`;
    const company = (await Company.findOne({ domain })) ?? (await Company.create({ name, domain, industry, size, ownerId: owner._id, tags: ["wholesale"] }));
    companies.push(company);
    const { contact } = await upsertContact({
      email: `${first}.${last}@${domain}`.toLowerCase(), firstName: first, lastName: last, city, country: "India", phone: `+91 9${int(100, 999)} ${int(10000, 99999)}`,
      source: "wholesale-enquiry", companyId: company._id, ownerId: owner._id, tags: ["wholesale"], lifecycleStage: pick(["lead", "mql", "sql", "sql"]), leadScore: int(45, 92),
      customFields: { "Wholesale tier": pick(["Silver", "Gold", "None"]), "Preferred channel": pick(["Email", "Phone"]) },
    }, ctx);
    await Contact.updateOne({ _id: contact._id }, { $set: { createdAt: ago(int(8, 90)) } }, { timestamps: false });
    wsContacts.push(contact);
  }
  out.companies = companies.length;

  // ---- deals in every stage ----
  const pipeline = (await listPipelines())[0];
  const stages = pipeline.stages;
  const pool = [...wsContacts, ...real.filter((c) => c.lifetimeValue > 20_000).slice(0, 14)];
  const plan = [[stages[0], 6], [stages[1], 5], [stages[2], 5], [stages[3], 4], [stages.find((s) => s.kind === "won"), 6], [stages.find((s) => s.kind === "lost"), 3]];
  let dealN = 0;
  for (const [stage, count] of plan) for (let k = 0; k < count; k++) {
    const c = pool[(dealN * 5) % pool.length];
    const { deal } = await createDeal({ title: `${pick(DEAL_TITLES)} - ${c.lastName ?? c.firstName ?? "Account"}`, value: int(18, 380) * 1000, contactId: c._id, ownerId: owner._id, expectedCloseDate: inDays(int(-8, 40)) }, ctx);
    if (String(stage._id) !== String(stages[0]._id)) await moveDeal(deal._id, { stageId: stage._id, ...(stage.kind === "lost" && { lostReason: pick(["Price", "No budget", "Went with competitor", "Bad timing"]) }) }, ctx);
    const entered = stage.kind === "open" ? ago(k % 3 === 0 ? int(18, 34) : int(1, 11)) : ago(int(3, 80));
    await Deal.updateOne({ _id: deal._id }, { $set: { stageEnteredAt: entered, createdAt: new Date(entered.getTime() - int(6, 40) * DAY), ...(stage.kind !== "open" && { closedAt: entered }), "stageHistory.$[last].enteredAt": entered } }, { timestamps: false, arrayFilters: [{ "last.leftAt": null }] });
    dealN++;
  }
  out.deals = dealN;

  // ---- notes, calls, meetings, tasks ----
  let acts = 0;
  const people = [...wsContacts, ...real.slice(0, 26)];
  for (const c of people) for (let k = 0; k < int(1, 3); k++) {
    const type = pick(["note", "note", "call", "meeting"]);
    const a = await createActivity({ type, contactId: c._id, title: { note: "Note", call: "Call", meeting: "Meeting" }[type], body: type === "call" ? pick(CALL_NOTES) : pick(NOTES), assigneeId: owner._id, ...(type !== "note" && { durationMin: int(5, 40) }) }, ctx).catch(() => null);
    if (a) { await Activity.updateOne({ _id: a._id }, { $set: { createdAt: ago(int(0, 55)) } }, { timestamps: false }); acts++; }
  }
  for (const [k, c] of people.slice(0, 22).entries()) {
    const dueAt = k < 4 ? ago(int(1, 4)) : k < 10 ? new Date(Date.now() + int(1, 9) * 3600_000) : inDays(int(1, 12));
    const t = await createActivity({ type: "task", title: TASKS[k % TASKS.length], contactId: c._id, dueAt, assigneeId: owner._id, ...(k === 12 && { recurrence: { freq: "weekly", interval: 1 } }) }, ctx);
    if (k >= 18) await Activity.updateOne({ _id: t._id }, { $set: { doneAt: ago(int(0, 3)) } });
    acts++;
  }
  out.activities = acts;

  // ---- tickets tied to real orders ----
  const buyers = real.filter((c) => c.orderCount > 0);
  let tk = 0;
  for (const [i, [subject, priority, body, answer]] of TICKETS.entries()) {
    const c = i === 7 ? wsContacts[0] : buyers[(i * 3 + 1) % buyers.length];
    const o = await Order.findOne({ contactId: c._id }).sort({ placedAt: -1 }).lean();
    const { ticket } = await createTicket({ subject, description: body.replace("{n}", o?.number ?? "my last order"), priority, tags: [], contactId: c._id, assigneeId: owner._id, channel: pick(["email", "email", "api"]) }, ctx);
    await Ticket.updateOne({ _id: ticket._id }, { $set: { createdAt: ago(int(0, 14)) } }, { timestamps: false });
    if (i % 4 !== 3) await reply(ticket._id, { body: answer, internal: false }, me, ctx);
    if (i % 3 === 1) await reply(ticket._id, { body: "Repeat customer, please keep the tone warm and offer a goodwill discount if needed.", internal: true }, me, ctx);
    if (i % 3 === 2) await updateTicket(ticket._id, { status: "solved" }, ctx);
    tk++;
  }
  out.tickets = tk;

  // ---- abandoned carts from real products ----
  const leads = real.filter((c) => c.orderCount === 0).slice(0, 6).concat(buyers.slice(-4));
  let carts = 0;
  for (const [i, c] of leads.entries()) {
    const o = await Order.findOne({ items: { $exists: true, $ne: [] } }).skip(int(0, 60)).lean();
    const line = o?.items?.[0]; if (!line) continue;
    await upsertCart({ cartId: `enrich-cart-${i}`, contact: { email: c.email }, items: [{ sku: line.sku, name: line.name, qty: 1, price: line.price }], currency: "INR", checkoutUrl: "https://orla.example/cart" }, ctx);
    if (i < 7) await Cart.updateOne({ key: `enrich-cart-${i}` }, { $set: { lastUpdatedAt: ago(int(1, 6)) } });
    carts++;
  }
  await sweepAbandonedCarts();
  out.carts = carts;

  // ---- templates, segments ----
  for (const [name, subject, bodyHtml] of TEMPLATES) if (!(await EmailTemplate.exists({ name }))) await EmailTemplate.create({ name, subject, bodyHtml });
  const f = (rules, op = "and") => ({ op, rules });
  const SEGS = [
    ["Newsletter subscribers", f([{ field: "tags", operator: "has", value: "newsletter" }, { field: "unsubscribed", operator: "is", value: false }])],
    ["VIP customers", f([{ field: "tags", operator: "has", value: "vip" }])],
    ["High value customers", f([{ field: "lifetimeValue", operator: "gt", value: 150000 }])],
    ["Repeat buyers", f([{ field: "orderCount", operator: "gte", value: 2 }])],
    ["First-time buyers", f([{ field: "orderCount", operator: "eq", value: 1 }])],
    ["Wholesale accounts", f([{ field: "tags", operator: "has", value: "wholesale" }])],
    ["Gone quiet (60+ days)", f([{ field: "orderCount", operator: "gte", value: 1 }, { field: "lastOrderAt", operator: "not_within_last_days", value: 60 }])],
    ["Window shoppers", f([{ field: "orderCount", operator: "eq", value: 0 }, { field: "source", operator: "is", value: "orla" }])],
    ["Mumbai and Delhi customers", f([{ field: "city", operator: "is", value: "Mumbai" }, { field: "city", operator: "is", value: "Delhi" }], "or")],
  ];
  const seg = {};
  for (const [name, filter] of SEGS) seg[name] = (await Segment.findOne({ name })) ?? (await createSegment({ name, kind: "dynamic", filter }, ctx));
  out.segments = SEGS.length;

  // ---- campaigns: two sent, one scheduled, two drafts ----
  const tpl = Object.fromEntries((await EmailTemplate.find().lean()).map((t) => [t.name, t]));
  const mk = (name, tplName, segName) => createCampaign({ name, subject: tpl[tplName].subject, bodyHtml: tpl[tplName].bodyHtml, templateId: tpl[tplName]._id, segmentId: seg[segName]._id, requireConsent: true }, ctx);
  const sent = [["Festive edit launch", "Festive collection", 16], ["Welcome back: new arrivals", "We miss you", 7]];
  for (const [name, t, daysAgo] of sent) {
    if (await Campaign.exists({ name })) continue;
    const c = await mk(name, t, "Newsletter subscribers");
    await startCampaign(c._id, {}, ctx);
    for (let n = 0; n < 8; n++) await runBatch({ campaignId: String(c._id) });
    const when = ago(daysAgo);
    const msgs = await EmailMessage.find({ campaignId: c._id }).lean();
    for (const m of msgs) {
      const sentAt = new Date(when.getTime() + int(0, 40) * 60_000);
      await EmailMessage.updateOne({ _id: m._id }, { $set: { sentAt, createdAt: sentAt } }, { timestamps: false });
      await Activity.updateMany({ "data.messageId": String(m._id), type: "email" }, { $set: { createdAt: sentAt } }, { timestamps: false });
      if (chance(0.58)) {
        const fresh = await EmailMessage.findById(m._id);
        await recordOpen(fresh);
        if (chance(0.3)) await recordClick(await EmailMessage.findById(m._id), 0);
        const at = new Date(sentAt.getTime() + int(20, 2200) * 60_000);
        await EmailMessage.updateOne({ _id: m._id }, { $set: { openedAt: at } }, { timestamps: false });
        await Activity.updateMany({ "data.messageId": String(m._id), type: "event" }, { $set: { createdAt: at } }, { timestamps: false });
      }
    }
    await Campaign.updateOne({ _id: c._id }, { $set: { startedAt: when, finishedAt: new Date(when.getTime() + 25 * 60_000), createdAt: new Date(when.getTime() - 2 * DAY) } }, { timestamps: false });
  }
  if (!(await Campaign.exists({ name: "Winter linen sale" }))) { const c = await mk("Winter linen sale", "Festive collection", "Newsletter subscribers"); await startCampaign(c._id, { scheduledAt: inDays(3) }, ctx); }
  if (!(await Campaign.exists({ name: "VIP early access" }))) await mk("VIP early access", "Order follow-up", "VIP customers");
  if (!(await Campaign.exists({ name: "Wholesale price list 2027" }))) await mk("Wholesale price list 2027", "Wholesale enquiry reply", "Wholesale accounts");
  out.campaigns = 5;

  // ---- automations (installed paused), saved views ----
  for (const key of ["welcome_series", "abandoned_cart", "win_back"]) if (!(await Automation.exists({ preset: key }))) await Automation.create({ ...PRESETS[key], active: false, preset: key, createdBy: owner._id });
  const views = [["VIPs and high spenders", { tag: "vip" }], ["Leads to call", { lifecycleStage: "lead" }], ["Customers", { lifecycleStage: "customer" }]];
  for (const [name, query] of views) if (!(await SavedView.exists({ name, userId: owner._id }))) await SavedView.create({ name, resource: "contacts", userId: owner._id, shared: true, query });

  out.rfm = await computeRfm();
  for (const [kind, title] of [["task_assigned", "Task due today: Send sample swatches"], ["deal_rotting", "A deal has not moved for 21 days"], ["ticket_created", "New high priority ticket: Where is my order?"]]) emit("notification", String(tenantId), { userId: String(owner._id), kind, title });
  await new Promise((r) => setTimeout(r, 400));
  return out;
}

if (!EMAIL) { console.error("Usage: node src/jobs/enrich.js --email <owner email> [--force]"); process.exit(1); }
await connectDb();
try {
  const owner = await User.findOne({ email: EMAIL }).setOptions({ skipTenant: true });
  if (!owner) { console.error(`No user with that email.`); process.exitCode = 1; }
  else {
    const done = await runWithTenant(owner.tenantId, () => Segment.exists({ name: "VIP customers" }));
    if (done && !process.argv.includes("--force")) { console.log("This workspace is already enriched. Use --force to add a second set."); process.exitCode = 1; }
    else {
      const t0 = Date.now();
      const result = await runWithTenant(owner.tenantId, () => enrich(owner, owner.tenantId));
      console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(1)}s`, result);
    }
  }
} finally { await disconnectDb(); }
