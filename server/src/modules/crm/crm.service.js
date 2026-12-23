/**
 * Orla  ->  ORLA CRM connector.  Copy this file to:  Orla/server/src/modules/crm/crm.service.js
 *
 * Install the SDK next to Orla's server once:   npm i ../../crm/packages/orla-crm-sdk
 *   (or copy that folder into Orla and point npm at it)
 *
 * Design rules, so the CRM can never hurt the store:
 *  - Every function is fire-and-forget and never throws. Checkout, signup and the contact form do not
 *    wait for the CRM and do not fail if it is down.
 *  - Calls go through a short timeout, a circuit breaker (5 failures in a row: stop calling for 30 s)
 *    and a bounded in-memory retry queue. Every job keeps ONE Idempotency-Key across retries, so a
 *    retry can never create a duplicate order or contact.
 *  - If CRM_API_KEY is empty the whole file does nothing.
 *  - Only business facts are sent (name, email, phone, orders). Never passwords, tokens or OTPs.
 */
import { ResilientCRM } from "./sdk/resilient.js";
import { mapUser, mapOrder, names, rupees } from "./orla.mapping.js";
import User from "../user/user.model.js";
import { logger } from "../../config/logger.js";
import { readConnection } from "./crm.config.js";

// The connection lives in the database (set from Admin > CRM). CRM_API_KEY / CRM_BASE_URL in .env still work as a fallback.
let crm = null;
let source = 'none'; // 'admin' | 'env' | 'none'

export function configureCrm(conn, from = 'admin') {
  const old = crm;
  if (!conn?.apiKey) { crm = null; source = 'none'; } else {
    crm = new ResilientCRM({
      apiKey: conn.apiKey,
      baseUrl: conn.baseUrl || 'http://localhost:5100',
      timeoutMs: 4000,
      breaker: { failureThreshold: 5, resetMs: 30_000 },
      queue: { max: 500, maxAttempts: 6 },
      onError: (err, info) => logger.warn({ crm: info.name, attempts: info.attempts, dropped: info.dropped, err: err.message }, 'CRM sync failed'),
    });
    source = from;
  }
  if (old) old.flush(3000).catch(() => {});
}

export const crmSource = () => source;

/** Runs once at startup: saved connection first, then .env. */
export async function loadCrmConnection() {
  try {
    const saved = await readConnection();
    if (saved) return configureCrm(saved, 'admin');
  } catch (err) { logger.warn({ err: err.message }, 'Could not read the saved CRM connection'); }
  if (process.env.CRM_API_KEY) configureCrm({ apiKey: process.env.CRM_API_KEY, baseUrl: process.env.CRM_BASE_URL }, 'env');
}
loadCrmConnection();

/** For a /health route or shutdown hook: await crmFlush(5000) before exiting. */
export const crmStats = () => (crm ? crm.stats() : { state: "disabled" });
export const crmFlush = (ms = 5000) => (crm ? crm.flush(ms) : Promise.resolve(true));

const guard = (fn) => (...args) => { if (!crm) return; try { fn(...args); } catch (err) { logger.warn({ err: err.message }, "CRM hook failed"); } };

/** After a user verifies their email (auth.controller.js -> verifyEmail) or logs in. */
export const crmSyncUser = guard((user) => crm.upsertContact(mapUser(user), { idempotencyKey: `orla:user:${user._id}:${new Date(user.updatedAt ?? 0).getTime()}` }));
export const crmTrackLogin = guard((user) => crm.trackEvent({ type: "login", contact: { externalId: String(user._id), email: user.email } }));

/**
 * Every place Orla changes an order already calls announceOrder(order): call this from there, once,
 * and creation, payment, shipping, delivery, cancellation and return are all covered.
 */
export const crmSyncOrder = guard((order) => {
  const userId = order.user?._id || order.user;
  (async () => {
    const user = order.user?.email ? order.user : await User.findById(userId).select("name email phone isEmailVerified").lean();
    if (!user?.email) return;
    const payload = mapOrder(order, user);
    crm.upsertOrder(payload, { idempotencyKey: `orla:order:${order._id}:${payload.status}:${new Date(order.updatedAt ?? order.createdAt).getTime()}` });
  })().catch((err) => logger.warn({ err: err.message }, "CRM order sync failed"));
});

/** After add / update / remove on the cart: pass the cart that getCart() returns. An empty cart is fine: the CRM ignores it. */
export const crmSyncCart = guard(async (userId, cart) => {
  const user = await User.findById(userId).select("email name").lean();
  if (!user?.email) return;
  crm.upsertCart({
    cartId: `orla-cart-${userId}`, contact: { externalId: String(userId), email: user.email, ...names(user.name) },
    items: (cart.items ?? []).map((l) => ({ sku: l.sku, productId: String(l.productId ?? l.product ?? ""), name: l.productName || l.name || "Item", qty: l.quantity, price: rupees(l.pricePaise) })),
    total: rupees(cart.subtotalPaise),
    ...(process.env.CRM_CART_URL && { checkoutUrl: process.env.CRM_CART_URL }),
  });
});

/** Newsletter signup form: an explicit opt-in, so marketing consent is recorded. */
export const crmNewsletter = guard((email) => {
  crm.upsertContact({ email, source: "newsletter", tags: ["newsletter"], consent: { marketing: true } });
  crm.trackEvent({ type: "newsletter_signup", contact: { email } });
});

/** Public contact form: becomes a support ticket the team can answer. */
export const crmContactForm = guard((c) => {
  crm.createTicket({
    subject: (c.about ? `${c.about}: ` : "") + String(c.message ?? "").slice(0, 80),
    description: String(c.message ?? ""),
    contact: { email: c.email, ...names(c.name), ...(c.whatsappNumber && { phone: c.whatsappNumber }) },
    channel: "contact-form", externalId: c._id ? String(c._id) : undefined,
  }, { idempotencyKey: c._id ? `orla:contact:${c._id}` : undefined });
});
