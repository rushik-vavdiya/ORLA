import { z } from "zod";
import { upsertContactSchema } from "../contacts/contact.validation.js";
import { ORDER_STATUSES } from "./order.models.js";

const money = z.number().min(0).max(1e10);
const item = z.object({
  sku: z.string().trim().max(100).optional(), productId: z.string().trim().max(100).optional(), name: z.string().trim().min(1).max(200),
  category: z.string().trim().max(100).optional(), qty: z.number().int().min(1).max(10000).default(1), price: money.default(0),
}).strict();

/** The contact travels inline: matched or created by email or externalId. */
const contactRef = upsertContactSchema;

export const orderSchema = z.object({
  externalId: z.string().trim().min(1).max(128), number: z.string().trim().max(60).optional(),
  contact: contactRef,
  status: z.enum(ORDER_STATUSES).default("placed"),
  currency: z.string().trim().length(3).toUpperCase().default("INR"),
  subtotal: money.optional(), discount: money.optional(), shipping: money.optional(), tax: money.optional(),
  total: money, refundedAmount: money.optional(),
  items: z.array(item).max(100).default([]),
  placedAt: z.coerce.date().max(new Date(Date.now() + 5 * 60_000), "placedAt is in the future").optional(),
  source: z.string().trim().max(60).optional(),
}).strict().refine((o) => (o.refundedAmount ?? 0) <= o.total, { message: "refundedAmount cannot exceed total", path: ["refundedAmount"] });

export const cartSchema = z.object({
  cartId: z.string().trim().min(1).max(128).optional(),
  contact: contactRef,
  items: z.array(item).max(100), total: money.optional(), currency: z.string().trim().length(3).toUpperCase().default("INR"),
  checkoutUrl: z.string().url().max(2000).refine((u) => /^https?:\/\//i.test(u), "checkoutUrl must be http(s)").optional(),
}).strict();

export const ordersQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional(),
  status: z.enum(ORDER_STATUSES).optional(), contactId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(),
}).strict();
