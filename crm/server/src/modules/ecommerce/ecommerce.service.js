import { Order, Cart } from "../orders/order.models.js";
import { Contact } from "../contacts/contact.model.js";
import { Tenant } from "../tenants/tenant.model.js";
import { currentTenantId } from "../../utils/tenantContext.js";

const DAY = 86_400_000;

/** RFM segment from 1-5 scores. Order matters: the first match wins. */
export function segmentOf(r, f) {
  if (r >= 4 && f >= 4) return "Champions";
  if (r <= 1 && f >= 4) return "Can't lose";
  if (r <= 2 && f >= 3) return "At risk";
  if (f >= 3) return "Loyal";
  if (r >= 4 && f <= 1) return "New customers";
  if (r >= 3) return "Potential loyalists";
  if (r <= 2 && f <= 2) return "Hibernating";
  return "Need attention";
}
export const RFM_SEGMENTS = ["Champions", "Loyal", "Potential loyalists", "New customers", "At risk", "Can't lose", "Hibernating", "Need attention"];

/** The same rules as segmentOf, as a $switch so MongoDB can label every customer in one pass. */
const segmentExpr = () => ({ $switch: { default: "Need attention", branches: [
  { case: { $and: [{ $gte: ["$r", 4] }, { $gte: ["$f", 4] }] }, then: "Champions" },
  { case: { $and: [{ $lte: ["$r", 1] }, { $gte: ["$f", 4] }] }, then: "Can't lose" },
  { case: { $and: [{ $lte: ["$r", 2] }, { $gte: ["$f", 3] }] }, then: "At risk" },
  { case: { $gte: ["$f", 3] }, then: "Loyal" },
  { case: { $and: [{ $gte: ["$r", 4] }, { $lte: ["$f", 1] }] }, then: "New customers" },
  { case: { $gte: ["$r", 3] }, then: "Potential loyalists" },
  { case: { $and: [{ $lte: ["$r", 2] }, { $lte: ["$f", 2] }] }, then: "Hibernating" },
] } });

/**
 * Scores every purchasing customer 1-5 on Recency, Frequency and Monetary value (rank-based quintiles,
 * so ties share a score) and writes the scores and segment onto the contacts, entirely inside MongoDB.
 * @returns {Promise<number>} customers scored
 */
export async function computeRfm() {
  await Contact.updateMany({ rfmSegment: { $exists: true }, orderCount: 0 }, { $unset: { rfmR: "", rfmF: "", rfmM: "", rfmSegment: "" } });
  // pos = rank by value: customers with equal values share a rank, so 1 order scores low for everyone who has 1
  const score = (pos) => ({ $max: [1, { $ceil: { $multiply: [5, { $divide: [pos, "$n"] }] } }] });
  const cume = () => ({ $rank: {} });
  await Order.aggregate([
    { $match: { counts: true } },
    { $group: { _id: "$contactId", last: { $max: "$placedAt" }, fr: { $sum: 1 }, mo: { $sum: "$net" } } },
    { $set: { negDays: { $multiply: [-1, { $floor: { $divide: [{ $subtract: ["$$NOW", "$last"] }, DAY] } }] } } },
    { $setWindowFields: { sortBy: { negDays: 1 }, output: { rPos: cume(), n: { $count: {}, window: { documents: ["unbounded", "unbounded"] } } } } },
    { $setWindowFields: { sortBy: { fr: 1 }, output: { fPos: cume() } } },
    { $setWindowFields: { sortBy: { mo: 1 }, output: { mPos: cume() } } },
    { $set: { r: score("$rPos"), f: score("$fPos"), m: score("$mPos") } },
    { $set: { segment: segmentExpr() } },
    { $project: { _id: 1, rfmR: "$r", rfmF: "$f", rfmM: "$m", rfmSegment: "$segment" } },
    { $merge: { into: Contact.collection.name, on: "_id", whenMatched: "merge", whenNotMatched: "discard" } },
  ]);
  await Tenant.updateOne({ _id: currentTenantId() }, { $set: { "settings.rfmComputedAt": new Date() } });
  return Contact.countDocuments({ rfmSegment: { $exists: true } });
}

export async function rfmOverview() {
  const [rows, tenant] = await Promise.all([
    Contact.aggregate([{ $match: { rfmSegment: { $exists: true }, mergedInto: null } }, { $group: { _id: "$rfmSegment", customers: { $sum: 1 }, revenue: { $sum: "$lifetimeValue" }, avgOrders: { $avg: "$orderCount" } } }]),
    Tenant.findById(currentTenantId()).select("settings").lean(),
  ]);
  const by = new Map(rows.map((r) => [r._id, r]));
  const total = rows.reduce((n, r) => n + r.customers, 0);
  return {
    computedAt: tenant?.settings?.rfmComputedAt ?? null, customers: total,
    segments: RFM_SEGMENTS.map((s) => ({ segment: s, customers: by.get(s)?.customers ?? 0, share: total ? +((by.get(s)?.customers ?? 0) / total).toFixed(3) : 0, revenue: Math.round(by.get(s)?.revenue ?? 0), avgOrders: +(by.get(s)?.avgOrders ?? 0).toFixed(2) })),
  };
}

/** Repeat-purchase rate, average order value and customer value, from contact stats. */
export async function repeatStats() {
  const [r] = await Contact.aggregate([
    { $match: { orderCount: { $gte: 1 }, mergedInto: null } },
    { $group: { _id: null, customers: { $sum: 1 }, repeat: { $sum: { $cond: [{ $gte: ["$orderCount", 2] }, 1, 0] } }, revenue: { $sum: "$lifetimeValue" }, orders: { $sum: "$orderCount" } } },
  ]);
  const s = r ?? { customers: 0, repeat: 0, revenue: 0, orders: 0 };
  return { customers: s.customers, repeatCustomers: s.repeat, repeatRate: s.customers ? +(s.repeat / s.customers).toFixed(3) : 0, revenue: Math.round(s.revenue), orders: s.orders, avgOrderValue: s.orders ? Math.round(s.revenue / s.orders) : 0, avgCustomerValue: s.customers ? Math.round(s.revenue / s.customers) : 0 };
}

/**
 * Products bought together: pairs of SKUs in the same order, with how often and how likely
 * (confidence = pair orders / orders containing the first product). Optional `sku` narrows to one product.
 */
export async function affinity({ sku, limit = 20 } = {}) {
  const base = [{ $match: { counts: true, "items.1": { $exists: true } } }, { $project: { skus: { $setUnion: [{ $filter: { input: "$items.sku", cond: { $ne: ["$$this", null] } } }, []] } } }, { $match: { "skus.1": { $exists: true } } }];
  const pairs = await Order.aggregate([
    ...base,
    { $project: { a: "$skus", b: "$skus" } }, { $unwind: "$a" }, { $unwind: "$b" },
    { $match: { $expr: { $lt: ["$a", "$b"] } } },
    ...(sku ? [{ $match: { $or: [{ a: sku }, { b: sku }] } }] : []),
    { $group: { _id: { a: "$a", b: "$b" }, orders: { $sum: 1 } } },
    { $sort: { orders: -1, "_id.a": 1, "_id.b": 1 } }, { $limit: limit },
  ]);
  const skus = [...new Set(pairs.flatMap((p) => [p._id.a, p._id.b]))];
  const [singles, names] = await Promise.all([
    Order.aggregate([{ $match: { counts: true, "items.sku": { $in: skus } } }, { $project: { skus: { $setUnion: ["$items.sku", []] } } }, { $unwind: "$skus" }, { $match: { skus: { $in: skus } } }, { $group: { _id: "$skus", orders: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { "items.sku": { $in: skus } } }, { $unwind: "$items" }, { $match: { "items.sku": { $in: skus } } }, { $group: { _id: "$items.sku", name: { $last: "$items.name" } } }]),
  ]);
  const count = new Map(singles.map((s) => [s._id, s.orders]));
  const name = new Map(names.map((n) => [n._id, n.name]));
  return pairs.map((p) => {
    const { a, b } = p._id;
    return { a, aName: name.get(a), b, bName: name.get(b), orders: p.orders, confidenceAB: +(p.orders / (count.get(a) || 1)).toFixed(3), confidenceBA: +(p.orders / (count.get(b) || 1)).toFixed(3) };
  });
}

/** Best sellers by revenue in a date range. */
export async function topProducts({ from, to, limit = 10 } = {}) {
  const match = { counts: true, ...((from || to) && { placedAt: { ...(from && { $gte: from }), ...(to && { $lt: to }) } }) };
  return (await Order.aggregate([
    { $match: match }, { $unwind: "$items" },
    { $group: { _id: { $ifNull: ["$items.sku", "$items.name"] }, name: { $last: "$items.name" }, units: { $sum: "$items.qty" }, revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } }, orders: { $sum: 1 } } },
    { $sort: { revenue: -1 } }, { $limit: limit },
  ])).map(({ _id, ...r }) => ({ sku: _id, ...r, revenue: Math.round(r.revenue) }));
}

/**
 * Monthly cohorts by first purchase: how many of each cohort bought again in month +1, +2 ...
 * Retention values are fractions of the cohort size (month 0 is always 1).
 */
export async function cohorts({ months = 12 } = {}) {
  const since = new Date(); since.setUTCDate(1); since.setUTCHours(0, 0, 0, 0); since.setUTCMonth(since.getUTCMonth() - (months - 1));
  const rows = await Order.aggregate([
    { $match: { counts: true } },
    { $group: { _id: "$contactId", first: { $min: "$placedAt" }, months: { $addToSet: { $dateToString: { format: "%Y-%m", date: "$placedAt" } } } } },
    { $match: { first: { $gte: since } } },
    { $project: { cohort: { $dateToString: { format: "%Y-%m", date: "$first" } }, months: 1 } },
    { $unwind: "$months" },
    { $group: { _id: { cohort: "$cohort", month: "$months" }, customers: { $sum: 1 } } },
  ]);
  const idx = (ym) => { const [y, m] = ym.split("-").map(Number); return y * 12 + m; };
  const by = new Map();
  for (const r of rows) {
    const c = by.get(r._id.cohort) ?? { cohort: r._id.cohort, size: 0, counts: {} };
    const off = idx(r._id.month) - idx(r._id.cohort);
    c.counts[off] = r.customers;
    if (off === 0) c.size = r.customers;
    by.set(r._id.cohort, c);
  }
  const nowIdx = idx(new Date().toISOString().slice(0, 7));
  return [...by.values()].sort((a, b) => a.cohort.localeCompare(b.cohort)).map((c) => ({
    cohort: c.cohort, size: c.size,
    retention: Array.from({ length: nowIdx - idx(c.cohort) + 1 }, (_, i) => (c.size ? +((c.counts[i] ?? 0) / c.size).toFixed(3) : 0)),
  }));
}

/** Abandoned cart recovery: counts, value at stake, value recovered. */
export async function cartStats({ from, to } = {}) {
  const match = (from || to) ? { lastUpdatedAt: { ...(from && { $gte: from }), ...(to && { $lt: to }) } } : {};
  const rows = await Cart.aggregate([{ $match: match }, { $group: { _id: "$status", n: { $sum: 1 }, value: { $sum: "$total" }, recovered: { $sum: { $ifNull: ["$recoveredValue", 0] } } } }]);
  const g = (s) => rows.find((r) => r._id === s) ?? { n: 0, value: 0, recovered: 0 };
  const lost = g("abandoned"), won = g("recovered");
  const everAbandoned = lost.n + won.n;
  return { active: g("active").n, abandoned: lost.n, recovered: won.n, converted: g("converted").n, abandonedValue: Math.round(lost.value), recoveredValue: Math.round(won.recovered), recoveryRate: everAbandoned ? +(won.n / everAbandoned).toFixed(3) : 0 };
}

export async function overview() {
  const since = new Date(Date.now() - 30 * DAY);
  const [repeat, rfm, carts, products, last30] = await Promise.all([
    repeatStats(), rfmOverview(), cartStats(), topProducts({ limit: 5 }),
    Order.aggregate([{ $match: { counts: true, placedAt: { $gte: since } } }, { $group: { _id: null, revenue: { $sum: "$net" }, orders: { $sum: 1 } } }]),
  ]);
  return { repeat, rfm, carts, topProducts: products, last30Days: { revenue: Math.round(last30[0]?.revenue ?? 0), orders: last30[0]?.orders ?? 0 } };
}
