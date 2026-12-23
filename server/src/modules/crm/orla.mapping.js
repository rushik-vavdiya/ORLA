/**
 * Pure mapping from Orla documents to CRM payloads (no Orla imports), shared by crm.service.js (live hooks)
 * and backfill-orla.js (history import), so both always produce identical CRM data.
 * Copy this file next to crm.service.js.
 */
export const rupees = (paise) => Math.round(Number(paise ?? 0)) / 100;
export const names = (full = "") => { const [firstName, ...rest] = full.trim().split(/\s+/); return { firstName: firstName || undefined, lastName: rest.join(" ") || undefined }; };

/** Orla order status -> CRM order status. A COD order is "placed" until it ships. */
const STATUS = { pending: "placed", confirmed: "placed", processing: "placed", shipped: "shipped", out_for_delivery: "shipped", delivered: "delivered", cancelled: "cancelled", returned: "refunded" };
const orderStatus = (o) => (o.orderStatus === "pending" || o.orderStatus === "confirmed" || o.orderStatus === "processing") && o.paymentStatus === "paid" ? "paid" : STATUS[o.orderStatus] ?? "placed";

export function mapUser(u) {
  return { externalId: String(u._id), email: u.email, ...names(u.name), phone: u.phone || undefined, source: "orla" };
  // lifecycleStage is deliberately NOT sent: the CRM promotes a contact to customer when an order arrives, and a later user sync must never demote them.
}
export function mapOrder(o, user) {
  return {
    externalId: String(o._id), number: o.orderNumber,
    contact: { externalId: String(user._id), email: user.email, ...names(user.name) },
    status: orderStatus(o), currency: "INR",
    subtotal: rupees(o.subtotalPaise), shipping: rupees(o.shippingFeePaise), total: rupees(o.totalPaise),
    ...(o.orderStatus === "returned" || o.paymentStatus === "refunded" ? { refundedAmount: rupees(o.totalPaise) } : {}),
    items: (o.items ?? []).filter((i) => i.sellerStatus !== "cancelled").map((i) => ({ sku: i.sku, productId: String(i.product), name: [i.productName, i.name].filter(Boolean).join(" - ") || "Item", qty: i.quantity, price: rupees(i.pricePaise) })),
    placedAt: o.createdAt, source: "orla",
  };
}

