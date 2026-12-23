import express from "express";
import { crm } from "./crm.js";

export const app = express();
app.use(express.json());

// 1. Someone signs up: create/update the contact and record the event. Your response does not wait for the CRM.
app.post("/signup", (req, res) => {
  const { email, name, city } = req.body;
  if (!email) return res.status(400).json({ error: "email required" });
  const [firstName, ...rest] = (name ?? "").split(" ");
  crm.upsertContact({ email, firstName, lastName: rest.join(" ") || undefined, city, source: "express-shop", consent: { marketing: req.body.marketing === true } });
  crm.trackEvent({ type: "signup", contact: { email }, properties: { plan: req.body.plan ?? "free" } });
  res.status(201).json({ ok: true });
});

// 2. Cart updated: the CRM abandons it for you if nobody checks out.
app.post("/cart", (req, res) => {
  crm.upsertCart({ cartId: req.body.cartId, contact: { email: req.body.email }, items: req.body.items, checkoutUrl: req.body.checkoutUrl });
  res.json({ ok: true });
});

// 3. Order placed (call it again with a new status to update the same order).
app.post("/checkout", (req, res) => {
  const { orderId, email, items = [], status = "paid" } = req.body;
  const total = items.reduce((n, i) => n + i.price * (i.qty ?? 1), 0);
  crm.upsertOrder({ externalId: String(orderId), contact: { email }, items, total, status });
  res.status(201).json({ ok: true, total });
});

// 4. Contact form becomes a support ticket.
app.post("/contact", (req, res) => {
  crm.createTicket({ subject: req.body.subject, description: req.body.message, contact: { email: req.body.email, firstName: req.body.name }, channel: "web-form" });
  res.status(202).json({ ok: true });
});

app.get("/health", (req, res) => res.json({ ok: true, crm: crm.stats() }));
