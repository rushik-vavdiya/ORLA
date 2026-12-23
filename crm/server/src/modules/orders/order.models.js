import { tenantModel } from "../../utils/model.js";

const item = { _id: false, sku: String, productId: String, name: String, category: String, qty: { type: Number, default: 1 }, price: { type: Number, default: 0 } };

export const ORDER_STATUSES = ["placed", "paid", "shipped", "delivered", "cancelled", "refunded"];

export const Order = tenantModel(
  "Order",
  {
    externalId: { type: String, required: true },
    number: String,
    contactId: { type: "ObjectId", ref: "Contact", required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "placed" },
    currency: { type: String, default: "INR" },
    subtotal: Number, discount: Number, shipping: Number, tax: Number,
    total: { type: Number, required: true, min: 0 },
    refundedAmount: { type: Number, default: 0 },
    // total minus refunds, 0 when cancelled: what the order is really worth
    net: { type: Number, default: 0 },
    // false for cancelled or fully refunded orders: they do not count as purchases
    counts: { type: Boolean, default: true },
    items: [item],
    placedAt: { type: Date, default: Date.now },
    paidAt: Date, shippedAt: Date, deliveredAt: Date, cancelledAt: Date, refundedAt: Date,
    source: String,
  },
  [
    { fields: { externalId: 1 }, options: { unique: true } },
    { fields: { contactId: 1, placedAt: -1 } },
    { fields: { placedAt: -1 } },
    { fields: { counts: 1, placedAt: -1 } },
    { fields: { "items.sku": 1 } },
  ]
);

export const Cart = tenantModel(
  "Cart",
  {
    key: { type: String, required: true },
    contactId: { type: "ObjectId", ref: "Contact", required: true },
    items: [item],
    total: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    checkoutUrl: String,
    status: { type: String, enum: ["active", "abandoned", "recovered", "converted", "empty"], default: "active" },
    lastUpdatedAt: { type: Date, default: Date.now },
    abandonedAt: Date,
    recoveredAt: Date,
    recoveredOrderId: { type: "ObjectId" },
    recoveredValue: Number,
  },
  [
    { fields: { key: 1 }, options: { unique: true } },
    { fields: { status: 1, lastUpdatedAt: 1 } },
    { fields: { contactId: 1, status: 1 } },
    { fields: { abandonedAt: -1 } },
  ]
);
