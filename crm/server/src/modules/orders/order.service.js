import { Order, Cart } from "./order.models.js";
import { Contact } from "../contacts/contact.model.js";
import { Activity } from "../activities/activity.model.js";
import { Tenant } from "../tenants/tenant.model.js";
import { upsertContact } from "../contacts/contact.service.js";
import { recordAudit } from "../audit/audit.service.js";
import { emit } from "../../utils/bus.js";
import { paginate } from "../../utils/pagination.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { NotFoundError } from "../../utils/errors.js";

const tid = () => currentTenantId();
const PROMOTE = ["subscriber", "lead", "mql", "sql"];
const STAMP = { paid: "paidAt", shipped: "shippedAt", delivered: "deliveredAt", cancelled: "cancelledAt", refunded: "refundedAt" };

/** Order value after refunds; cancelled orders are worth nothing. */
export function valueOf({ status, total, refundedAmount = 0 }) {
  const refunded = status === "refunded" && !refundedAmount ? total : refundedAmount;
  const net = status === "cancelled" ? 0 : Math.max(total - refunded, 0);
  return { refundedAmount: status === "cancelled" ? 0 : refunded, net, counts: status !== "cancelled" && net > 0 };
}

const LADDER = ["paid", "shipped", "delivered"];
/** A new order created already shipped was also paid: stamp every step up to its status. */
function initialStamps(status, at) {
  const steps = LADDER.includes(status) ? LADDER.slice(0, LADDER.indexOf(status) + 1) : status === "refunded" ? ["paid", "refunded"] : status === "cancelled" ? ["cancelled"] : [];
  return Object.fromEntries(steps.map((st) => [STAMP[st], at]));
}

/** Recomputes lifetime value and order stats from the orders themselves (one aggregation). */
export async function recomputeContactStats(contactId) {
  const [s] = await Order.aggregate([
    { $match: { contactId, counts: true } },
    { $group: { _id: null, ltv: { $sum: "$net" }, n: { $sum: 1 }, first: { $min: "$placedAt" }, last: { $max: "$placedAt" } } },
  ]);
  const set = { lifetimeValue: s?.ltv ?? 0, orderCount: s?.n ?? 0, firstOrderAt: s?.first ?? null, lastOrderAt: s?.last ?? null };
  if (s?.n) await Contact.updateOne({ _id: contactId, lifecycleStage: { $in: PROMOTE } }, { $set: { lifecycleStage: "customer" } });
  await Contact.updateOne({ _id: contactId }, { $set: set, ...(s?.last && { $max: { lastActivityAt: s.last } }) });
  return set;
}

/** A purchase closes the contact's open carts: abandoned ones count as recovered revenue. */
async function closeCarts(order) {
  const carts = await Cart.find({ contactId: order.contactId, status: { $in: ["active", "abandoned"] } }).lean();
  for (const c of carts) {
    const recovered = c.status === "abandoned" && order.placedAt >= c.abandonedAt;
    await Cart.updateOne({ _id: c._id, status: c.status }, { $set: recovered ? { status: "recovered", recoveredAt: new Date(), recoveredOrderId: order._id, recoveredValue: order.net } : { status: "converted" } });
    if (recovered) emit("cart.recovered", tid(), { contactId: String(order.contactId), cartId: String(c._id), orderId: String(order._id), value: order.net });
  }
}

/**
 * Creates or updates an order by its store `externalId` (idempotent). A repeated call with the same
 * data changes nothing; a status change records its timestamp, updates lifetime value and emits events.
 * @returns {Promise<{order:object, created:boolean, changed:boolean}>}
 */
export async function upsertOrder(input, ctx) {
  const { contact: contactInput, ...fields } = input;
  const { contact } = await upsertContact(contactInput, { ...ctx, source: ctx.source ?? "api" });
  const existing = await Order.findOne({ externalId: fields.externalId });
  const now = new Date();

  if (!existing) {
    const stamps = initialStamps(fields.status, fields.placedAt ?? now);
    let order;
    try {
      order = await Order.create({ ...fields, ...stamps, contactId: contact._id, placedAt: fields.placedAt ?? now, source: fields.source ?? ctx.source, ...valueOf(fields) });
    } catch (e) {
      if (e.code === 11000) return upsertOrder(input, ctx); // concurrent create: now an update
      throw e;
    }
    await recomputeContactStats(contact._id);
    await closeCarts(order);
    await Activity.create({ type: "order", contactId: contact._id, title: `Order ${order.number ?? order.externalId} placed`, data: { orderId: String(order._id), total: order.total, currency: order.currency, status: order.status, items: order.items.length }, occurredAt: order.placedAt, source: ctx.source ?? "api" });
    await recordAudit({ actor: ctx.actor, entity: "orders", entityId: order._id, action: "create", after: { externalId: order.externalId, total: order.total, status: order.status }, requestId: ctx.requestId });
    emit("order.placed", tid(), { contactId: String(contact._id), orderId: String(order._id), externalId: order.externalId, total: order.total, currency: order.currency, items: order.items.map((i) => ({ sku: i.sku, name: i.name, qty: i.qty })) });
    if (order.status !== "placed") emit("order.updated", tid(), { contactId: String(contact._id), orderId: String(order._id), status: order.status, previousStatus: null, total: order.total });
    return { order: order.toObject(), created: true, changed: true };
  }

  const set = {};
  for (const k of ["number", "currency", "subtotal", "discount", "shipping", "tax", "total", "items", "source"]) if (fields[k] !== undefined && JSON.stringify(fields[k]) !== JSON.stringify(existing[k]?.toObject?.() ?? existing[k])) set[k] = fields[k];
  const next = { status: fields.status, total: fields.total ?? existing.total, refundedAmount: fields.refundedAmount ?? existing.refundedAmount };
  Object.assign(set, valueOf(next));
  if (fields.status !== existing.status) { set.status = fields.status; if (STAMP[fields.status] && !existing[STAMP[fields.status]]) set[STAMP[fields.status]] = now; }
  const dirty = Object.entries(set).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(existing[k]?.toObject?.() ?? existing[k]));
  if (!dirty.length) return { order: existing.toObject(), created: false, changed: false };

  const before = existing.toObject();
  const order = await Order.findOneAndUpdate({ _id: existing._id }, { $set: Object.fromEntries(dirty) }, { returnDocument: "after" });
  await recomputeContactStats(order.contactId);
  await recordAudit({ actor: ctx.actor, entity: "orders", entityId: order._id, action: "update", before, after: order, requestId: ctx.requestId });
  if (order.status !== before.status) {
    await Activity.create({ type: "order", contactId: order.contactId, title: `Order ${order.number ?? order.externalId} ${order.status}`, data: { orderId: String(order._id), status: order.status, previousStatus: before.status, total: order.total }, source: ctx.source ?? "api" });
    emit("order.updated", tid(), { contactId: String(order.contactId), orderId: String(order._id), status: order.status, previousStatus: before.status, total: order.total });
  }
  return { order: order.toObject(), created: false, changed: true };
}

/**
 * Cart snapshot from a storefront. One live cart per cart id (or per contact). An empty cart is
 * never abandoned; touching an abandoned cart brings it back to active.
 */
export async function upsertCart(input, ctx) {
  const { contact: ci, cartId, items, checkoutUrl, currency } = input;
  const { contact } = await upsertContact(ci, { ...ctx, source: ctx.source ?? "api" });
  const total = input.total ?? items.reduce((n, i) => n + i.price * i.qty, 0);
  const key = cartId ?? `contact:${contact._id}`;
  const cart = await Cart.findOneAndUpdate(
    { key },
    { $set: { contactId: contact._id, items, total, currency, checkoutUrl, status: items.length ? "active" : "empty", lastUpdatedAt: new Date() }, $unset: { abandonedAt: "" }, $setOnInsert: { key } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();
  return { cart };
}

/**
 * Marks carts untouched for the tenant's abandon window as abandoned, once each, and emits
 * cart.abandoned (automations and webhooks listen to it). Claiming is atomic, so two sweeps cannot both fire.
 */
export async function sweepAbandonedCarts(limit = 200) {
  const minutes = (await Tenant.findById(tid()).select("settings").lean())?.settings?.cartAbandonMinutes ?? 60;
  const due = await Cart.find({ status: "active", "items.0": { $exists: true }, lastUpdatedAt: { $lt: new Date(Date.now() - minutes * 60_000) } }).limit(limit).lean();
  let n = 0;
  for (const c of due) {
    const claimed = await Cart.findOneAndUpdate({ _id: c._id, status: "active", lastUpdatedAt: c.lastUpdatedAt }, { $set: { status: "abandoned", abandonedAt: new Date() } }, { returnDocument: "after" }).lean();
    if (!claimed) continue;
    n++;
    await Activity.create({ type: "event", contactId: c.contactId, title: `Cart abandoned (${c.currency} ${c.total})`, data: { type: "cart.abandoned", cartId: String(c._id), total: c.total, items: c.items.length }, source: "system" });
    emit("cart.abandoned", tid(), { contactId: String(c.contactId), cartId: String(c._id), total: c.total, currency: c.currency, checkoutUrl: c.checkoutUrl, items: c.items.map((i) => ({ sku: i.sku, name: i.name, qty: i.qty })) });
  }
  return n;
}

export async function listOrders(q) {
  const f = { ...(q.status && { status: q.status }), ...(q.contactId && { contactId: q.contactId }), ...((q.from || q.to) && { placedAt: { ...(q.from && { $gte: q.from }), ...(q.to && { $lt: q.to }) } }) };
  return paginate(Order, { filter: f, limit: q.limit, cursor: q.cursor });
}
export async function getOrder(id) {
  const o = await Order.findById(id).lean();
  if (!o) throw new NotFoundError("Order not found");
  return o;
}
export const presentOrder = ({ _id, tenantId, ...o }) => ({ id: String(_id), ...o, contactId: String(o.contactId) }); // eslint-disable-line no-unused-vars
