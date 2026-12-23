/**
 * Demo data: one workspace with a team, 200 contacts, orders, carts, 40 deals, activities, tickets,
 * templates, segments and sample automations. Everything goes through the real services, so the data
 * has the same shape, events and audit trail as live use. Deterministic (fixed random seed).
 *
 *   npm run seed             create the demo workspace (stops if it exists)
 *   npm run seed -- --reset  delete it first and start again
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../config/db.js";
import "../modules/index.js";
import { Tenant } from "../modules/tenants/tenant.model.js";
import { User } from "../modules/users/user.model.js";
import { Contact } from "../modules/contacts/contact.model.js";
import { Company } from "../modules/companies/company.model.js";
import { Deal } from "../modules/deals/deal.model.js";
import { Activity } from "../modules/activities/activity.model.js";
import { Cart } from "../modules/orders/order.models.js";
import { Ticket } from "../modules/tickets/ticket.models.js";
import { EmailTemplate } from "../modules/emails/email.models.js";
import { CustomFieldDef } from "../modules/workspace/workspace.models.js";
import { Automation } from "../modules/automations/automation.models.js";
import { PRESETS } from "../modules/automations/presets.js";
import { register } from "../modules/auth/auth.service.js";
import { upsertContact } from "../modules/contacts/contact.service.js";
import { upsertOrder, upsertCart, sweepAbandonedCarts } from "../modules/orders/order.service.js";
import { createDeal, moveDeal } from "../modules/deals/deal.service.js";
import { listPipelines } from "../modules/deals/pipeline.service.js";
import { createActivity } from "../modules/activities/activity.service.js";
import { createTicket, reply, updateTicket } from "../modules/tickets/ticket.service.js";
import { createSegment } from "../modules/segments/segment.service.js";
import { computeRfm } from "../modules/ecommerce/ecommerce.service.js";
import { runWithTenant } from "../utils/tenantContext.js";
import { emit } from "../utils/bus.js";

const SLUG = "orla-demo";
const PASSWORD = process.env.SEED_PASSWORD || "orla-demo-1234";
const DAY = 86_400_000;

// mulberry32: the same numbers on every run, so demos and screenshots are repeatable
let state = 0x0a11a;
const rand = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list) => list[Math.floor(rand() * list.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const chance = (p) => rand() < p;
const ago = (days) => new Date(Date.now() - days * DAY - int(0, 80_000_000) % DAY);

const FIRST = ["Aarav", "Anaya", "Vihaan", "Diya", "Arjun", "Isha", "Kabir", "Meera", "Rohan", "Saanvi", "Aditya", "Tara", "Neel", "Riya", "Dev", "Kiara", "Yash", "Nisha", "Ishaan", "Pooja", "Karan", "Sneha", "Varun", "Anika", "Manav", "Zoya", "Reyansh", "Myra", "Sahil", "Leela"];
const LAST = ["Sharma", "Mehta", "Iyer", "Nair", "Kapoor", "Reddy", "Bose", "Shah", "Patel", "Menon", "Gupta", "Rao", "Joshi", "Das", "Khanna", "Chopra", "Malhotra", "Verma", "Pillai", "Sethi"];
const CITIES = [["Mumbai", 24], ["Delhi", 18], ["Bengaluru", 18], ["Pune", 10], ["Hyderabad", 9], ["Chennai", 8], ["Kolkata", 6], ["Jaipur", 4], ["Ahmedabad", 3]];
const SOURCES = ["website", "instagram", "referral", "newsletter", "trade-show", "google-ads"];
const TAGS = ["vip", "wholesale", "gifting", "newsletter", "wedding", "repeat-buyer", "sample-request"];
const PRODUCTS = [
  { sku: "SCARF-SILK", name: "Silk Scarf", price: 2400, category: "Accessories" }, { sku: "SHIRT-LINEN", name: "Linen Shirt", price: 3200, category: "Apparel" },
  { sku: "THROW-WOOL", name: "Wool Throw", price: 5400, category: "Home" }, { sku: "CUSHION-IKAT", name: "Ikat Cushion Cover", price: 1200, category: "Home" },
  { sku: "BAG-TOTE", name: "Canvas Tote", price: 1800, category: "Accessories" }, { sku: "DRESS-COT", name: "Cotton Dress", price: 4200, category: "Apparel" },
  { sku: "BED-SET", name: "Percale Bed Set", price: 6800, category: "Home" }, { sku: "STOLE-PASH", name: "Pashmina Stole", price: 9800, category: "Accessories" },
  { sku: "KURTA-HAND", name: "Handloom Kurta", price: 3600, category: "Apparel" }, { sku: "NAPKIN-SET", name: "Table Napkins (set of 6)", price: 1500, category: "Home" },
];
const CITY_LIST = CITIES.flatMap(([c, n]) => Array(n).fill(c));

async function wipe() {
  const t = await Tenant.findOne({ slug: SLUG }).lean();
  if (!t) return;
  for (const name of mongoose.modelNames()) {
    const M = mongoose.model(name);
    if (name !== "Tenant" && M.schema.path("tenantId")) await M.deleteMany({ tenantId: t._id }).setOptions({ skipTenant: true });
  }
  await Tenant.deleteOne({ _id: t._id });
  console.log(`Removed the existing "${SLUG}" workspace.`);
}

async function seed() {
  const { tenant, user: owner } = await register({ workspace: "Orla Demo", name: "Demo Owner", email: "demo@orla.test", password: PASSWORD });
  await Tenant.updateOne({ _id: tenant._id }, { $set: { slug: SLUG } });
  return runWithTenant(tenant._id, async () => {
    const ctx = { actor: { id: String(owner._id), name: owner.name, kind: "user" }, requestId: "seed", source: "seed" };
    const hash = await bcrypt.hash(PASSWORD, 10);

    // ---- team ----
    const team = [owner];
    for (const [name, email, role] of [["Maya Menon", "maya@orla.test", "manager"], ["Arun Kulkarni", "arun@orla.test", "agent"], ["Sana Qureshi", "sana@orla.test", "agent"], ["Vik Anand", "vik@orla.test", "viewer"]])
      team.push(await User.create({ name, email, role, passwordHash: hash }));
    const sellers = team.slice(0, 4);

    await CustomFieldDef.create([{ key: "Preferred channel", label: "Preferred channel", type: "select", options: ["Email", "WhatsApp", "Phone"] }, { key: "Birthday month", label: "Birthday month", type: "text" }, { key: "Plan", label: "Wholesale tier", type: "select", options: ["None", "Silver", "Gold"] }]);

    // ---- companies ----
    const companies = await Company.create(["Studio Kala", "Banyan Interiors", "The Loom House", "Nila Boutique", "Saffron & Co", "Kora Living", "Atelier Dev", "Maple Homes", "Ranga Design", "Veda Stays", "Thread & Needle", "Okra Hospitality"].map((name, i) => ({ name, domain: `${name.toLowerCase().replace(/[^a-z]+/g, "")}.in`, industry: i % 3 === 0 ? "Interior design" : i % 3 === 1 ? "Retail" : "Hospitality", size: pick(["1-10", "11-50", "51-200"]), ownerId: pick(sellers)._id })));

    // ---- contacts ----
    const contacts = [];
    for (let i = 0; i < 200; i++) {
      const first = pick(FIRST), last = pick(LAST);
      const created = ago(int(1, 150));
      const wholesale = chance(0.12);
      const { contact } = await upsertContact({
        email: `${first}.${last}${i}@${pick(["gmail.com", "outlook.com", "yahoo.in", "icloud.com"])}`.toLowerCase(), firstName: first, lastName: last,
        phone: `+91 9${int(100, 999)} ${int(10000, 99999)}`, city: pick(CITY_LIST), country: "India", source: pick(SOURCES),
        tags: [...new Set([...(chance(0.5) ? [pick(TAGS)] : []), ...(wholesale ? ["wholesale"] : []), ...(chance(0.2) ? ["newsletter"] : [])])],
        customFields: { "Preferred channel": pick(["Email", "WhatsApp", "Phone"]), ...(wholesale && { Plan: pick(["Silver", "Gold"]) }) },
        consent: { marketing: chance(0.72) }, ownerId: pick(sellers)._id, ...(wholesale && chance(0.7) && { companyId: pick(companies)._id }),
        leadScore: int(5, 95), lifecycleStage: pick(["subscriber", "lead", "lead", "mql", "sql"]),
      }, ctx);
      await Contact.updateOne({ _id: contact._id }, { $set: { createdAt: created } }, { timestamps: false });
      contacts.push(contact);
    }

    // ---- orders: a long tail, with a few loyal heavy buyers ----
    let orderNo = 1000, orders = 0;
    for (const [idx, c] of contacts.entries()) {
      const tier = idx < 12 ? "loyal" : idx < 60 ? "repeat" : idx < 110 ? "once" : "none";
      if (tier === "none") continue;
      const n = tier === "loyal" ? int(5, 9) : tier === "repeat" ? int(2, 4) : 1;
      for (let k = 0; k < n; k++) {
        const items = Array.from({ length: int(1, 3) }, () => { const p = pick(PRODUCTS); return { ...p, qty: int(1, 2) }; });
        const total = items.reduce((s, i) => s + i.price * i.qty, 0);
        const status = chance(0.05) ? "cancelled" : chance(0.05) ? "refunded" : pick(["delivered", "delivered", "delivered", "shipped", "paid"]);
        const placedAt = tier === "loyal" ? ago(int(1, 300) * (k + 1) / n) : ago(int(2, 330));
        await upsertOrder({ externalId: `ORD-${++orderNo}`, number: `#${orderNo}`, contact: { email: c.email }, total, status, items, placedAt, ...(status === "refunded" && { refundedAmount: total }) }, ctx);
        orders++;
      }
    }

    // ---- carts ----
    const shoppers = contacts.slice(110, 122);
    for (const [i, c] of shoppers.entries()) {
      const it = [{ ...pick(PRODUCTS), qty: 1 }];
      await upsertCart({ cartId: `cart-${i}`, contact: { email: c.email }, items: it, currency: "INR", checkoutUrl: `https://orla.example/cart/${i}` }, ctx);
      if (i < 9) await Cart.updateOne({ key: `cart-${i}` }, { $set: { lastUpdatedAt: ago(int(1, 6)) } });
    }
    const abandoned = await sweepAbandonedCarts();

    // ---- deals ----
    const pipeline = (await listPipelines())[0];
    const stages = pipeline.stages;
    const [lead, qualified, proposal, negotiation, won, lost] = stages;
    const dealTitles = ["Boutique restock", "Wedding trousseau order", "Hotel linen refresh", "Corporate gifting - Diwali", "Showroom cushions", "Studio bulk order", "Villa furnishing", "Resort bed sets", "Festive hampers", "Retail partnership"];
    const dealPlan = [[lead, 9], [qualified, 8], [proposal, 7], [negotiation, 6], [won, 7], [lost, 3]];
    let dealCount = 0;
    for (const [stage, count] of dealPlan) {
      for (let k = 0; k < count; k++) {
        const c = pick(contacts.slice(0, 120));
        const { deal } = await createDeal({ title: `${pick(dealTitles)} - ${c.lastName}`, value: int(15, 400) * 1000, contactId: c._id, ownerId: pick(sellers)._id, expectedCloseDate: new Date(Date.now() + int(-10, 45) * DAY) }, ctx);
        if (stage._id !== stages[0]._id) await moveDeal(deal._id, { stageId: stage._id, ...(stage.kind === "lost" && { lostReason: pick(["Price", "No budget", "Went with competitor"]) }) }, ctx);
        const entered = stage.kind === "open" ? ago(k % 4 === 0 ? int(20, 40) : int(1, 12)) : ago(int(3, 90));
        await Deal.updateOne({ _id: deal._id }, { $set: { stageEnteredAt: entered, createdAt: new Date(entered.getTime() - int(5, 40) * DAY), ...(stage.kind !== "open" && { closedAt: entered }), "stageHistory.$[last].enteredAt": entered } }, { timestamps: false, arrayFilters: [{ "last.leftAt": null }] });
        dealCount++;
      }
    }

    // ---- activities and tasks ----
    let acts = 0;
    for (const c of contacts.slice(0, 90)) {
      for (let k = 0; k < int(1, 4); k++) {
        const type = pick(["note", "call", "meeting", "email"]);
        const at = ago(int(0, 60));
        const a = await createActivity({ type, contactId: c._id, title: { note: "Note", call: "Call", meeting: "Meeting", email: "Email" }[type], body: pick(["Asked about wholesale pricing.", "Wants delivery before the festive week.", "Loved the linen samples, comparing two colourways.", "Requested a catalogue by WhatsApp.", "Happy with last order, may reorder in March."]), occurredAt: at, ...(type === "call" && { durationMin: int(3, 25), outcome: pick(["Connected", "No answer", "Left voicemail"]) }) }, ctx);
        await Activity.updateOne({ _id: a._id }, { $set: { createdAt: at } }, { timestamps: false });
        acts++;
      }
    }
    const taskTitles = ["Send sample swatches", "Follow up on quote", "Confirm delivery date", "Call about restock", "Share price list", "Check payment status"];
    for (const [k, c] of contacts.slice(0, 24).entries()) {
      const dueAt = k < 5 ? ago(int(1, 5)) : k < 11 ? new Date(Date.now() + int(0, 6) * 3600_000) : new Date(Date.now() + int(1, 14) * DAY);
      const t = await createActivity({ type: "task", title: pick(taskTitles), contactId: c._id, dueAt, assigneeId: pick(sellers)._id, ...(k === 20 && { recurrence: { freq: "weekly", interval: 1 } }) }, ctx);
      if (k >= 21) await Activity.updateOne({ _id: t._id }, { $set: { doneAt: ago(int(0, 3)) } });
      acts++;
    }

    // ---- tickets ----
    const subjects = [["Where is my order?", "high"], ["Wrong size delivered", "normal"], ["Refund for cancelled order", "urgent"], ["Colour looks different from the photo", "low"], ["Need invoice with GST number", "normal"], ["Cushion cover has a loose thread", "normal"], ["Change delivery address", "high"], ["Wholesale price list request", "low"], ["Order arrived damaged", "urgent"], ["Gift wrap not included", "low"], ["Can I exchange for a larger size?", "normal"], ["Payment deducted but no order", "urgent"]];
    for (const [k, [subject, priority]] of subjects.entries()) {
      const c = pick(contacts.slice(0, 110));
      const { ticket } = await createTicket({ subject, description: `Hi, ${subject.toLowerCase()} Please help. Thanks.`, priority, tags: [], contactId: c._id, assigneeId: k % 3 === 0 ? undefined : pick(sellers)._id, channel: pick(["email", "api", "manual"]) }, ctx);
      const created = ago(int(0, 12));
      await Ticket.updateOne({ _id: ticket._id }, { $set: { createdAt: created } }, { timestamps: false });
      if (k % 4 !== 3) await reply(ticket._id, { body: "Thanks for writing in. We are looking into this and will update you shortly.", internal: false }, { id: String(owner._id), name: owner.name }, ctx);
      if (k % 5 === 1) await reply(ticket._id, { body: "Customer is a repeat buyer, please prioritise.", internal: true }, { id: String(owner._id), name: owner.name }, ctx);
      if (k % 6 === 2) await updateTicket(ticket._id, { status: "solved" }, ctx);
    }

    // ---- templates, segments, automations ----
    await EmailTemplate.create([
      { name: "Welcome", subject: "Welcome to Orla, {{firstName|there}}", bodyHtml: "<p>Hello {{firstName|there}},</p><p>Thank you for joining us. Browse the new collection whenever you like.</p><p>The Orla team</p>" },
      { name: "Order follow-up", subject: "How is your order, {{firstName|friend}}?", bodyHtml: "<p>Hello {{firstName|there}},</p><p>We hope your order arrived well. Reply to this email if anything is not right.</p>" },
      { name: "We miss you", subject: "A note from Orla", bodyHtml: "<p>Hello {{firstName|there}},</p><p>It has been a while. Here is what is new since your last visit.</p>" },
    ]);
    const f = (rules) => ({ op: "and", rules });
    await createSegment({ name: "High value customers", kind: "dynamic", filter: f([{ field: "lifetimeValue", operator: "gt", value: 15000 }]) }, ctx);
    await createSegment({ name: "Mumbai leads", kind: "dynamic", filter: f([{ field: "city", operator: "is", value: "Mumbai" }, { field: "lifecycleStage", operator: "in", value: ["lead", "mql", "sql"] }]) }, ctx);
    await createSegment({ name: "Newsletter subscribers", kind: "dynamic", filter: f([{ field: "tags", operator: "has", value: "newsletter" }]) }, ctx);
    await createSegment({ name: "Wholesale", kind: "dynamic", filter: f([{ field: "tags", operator: "has", value: "wholesale" }]) }, ctx);
    for (const key of ["welcome_series", "abandoned_cart", "win_back"]) await Automation.create({ ...PRESETS[key], active: false, preset: key, createdBy: owner._id });

    const scored = await computeRfm();
    for (const [kind, title] of [["task_assigned", "Task assigned: Follow up on quote"], ["deal_rotting", "A deal has not moved for 21 days"], ["mention", "Maya mentioned you in a note"]]) emit("notification", String(tenant._id), { userId: String(owner._id), kind, title });
    await new Promise((r) => setTimeout(r, 400));

    return { contacts: contacts.length, orders, abandoned, deals: dealCount, activities: acts, tickets: subjects.length, rfm: scored, tenant: String(tenant._id) };
  });
}

await connectDb();
try {
  if (process.argv.includes("--reset")) await wipe();
  else if (await Tenant.exists({ slug: SLUG })) { console.log(`The "${SLUG}" workspace already exists. Run "npm run seed -- --reset" to recreate it.`); process.exitCode = 1; }
  if (!process.exitCode) {
    const t0 = Date.now();
    const r = await seed();
    console.log(`Seeded in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, r);
    console.log(`\nSign in at the web app with:\n  email     demo@orla.test\n  password  ${PASSWORD}\n  (teammates maya@, arun@, sana@, vik@orla.test use the same password)`);
  }
} finally { await disconnectDb(); }
