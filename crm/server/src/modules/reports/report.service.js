import { Order } from "../orders/order.models.js";
import { Contact } from "../contacts/contact.model.js";
import { Deal } from "../deals/deal.model.js";
import { Activity } from "../activities/activity.model.js";
import { Ticket } from "../tickets/ticket.models.js";
import { BadRequestError } from "../../utils/errors.js";

const DAY = 86_400_000;
const GROUP = { day: "%Y-%m-%d", month: "%Y-%m" };

/** Resolves {from,to,group}: default last 30 days; max 366 days; `to` is exclusive. */
export function range({ from, to, group } = {}) {
  const end = to ?? new Date(Date.now() + 1000);
  const start = from ?? new Date(end.getTime() - 30 * DAY);
  if (start >= end) throw new BadRequestError("`from` must be before `to`");
  if (end - start > 366 * DAY) throw new BadRequestError("Range is limited to 366 days");
  return { from: start, to: end, group: group ?? (end - start > 92 * DAY ? "month" : "day") };
}

/** Fills missing buckets with zeros so charts have no gaps. */
function fill({ from, to, group }, rows, zero) {
  const map = new Map(rows.map((r) => [r._id, r]));
  const out = [];
  const d = new Date(from);
  if (group === "month") d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  while (d < to) {
    const k = d.toISOString().slice(0, group === "month" ? 7 : 10);
    const { _id, ...r } = map.get(k) ?? { _id: k, ...zero }; // eslint-disable-line no-unused-vars
    out.push({ period: k, ...r });
    if (group === "month") d.setUTCMonth(d.getUTCMonth() + 1); else d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export async function revenue(q) {
  const r = range(q);
  const rows = await Order.aggregate([
    { $match: { counts: true, placedAt: { $gte: r.from, $lt: r.to } } },
    { $group: { _id: { $dateToString: { format: GROUP[r.group], date: "$placedAt" } }, revenue: { $sum: "$net" }, orders: { $sum: 1 } } },
  ]);
  const series = fill(r, rows, { revenue: 0, orders: 0 }).map((x) => ({ ...x, revenue: Math.round(x.revenue) }));
  const revenueTotal = series.reduce((n, x) => n + x.revenue, 0), orders = series.reduce((n, x) => n + x.orders, 0);
  return { ...meta(r), totals: { revenue: revenueTotal, orders, avgOrderValue: orders ? Math.round(revenueTotal / orders) : 0 }, series };
}

export async function contactsGrowth(q) {
  const r = range(q);
  const rows = await Contact.aggregate([
    { $match: { mergedInto: null, createdAt: { $gte: r.from, $lt: r.to } } },
    { $group: { _id: { $dateToString: { format: GROUP[r.group], date: "$createdAt" } }, created: { $sum: 1 } } },
  ]);
  const series = fill(r, rows, { created: 0 });
  return { ...meta(r), total: series.reduce((n, x) => n + x.created, 0), series };
}

export async function sources(q) {
  const r = range(q);
  const rows = await Contact.aggregate([
    { $match: { mergedInto: null, createdAt: { $gte: r.from, $lt: r.to } } },
    { $group: { _id: { $ifNull: ["$source", "unknown"] }, contacts: { $sum: 1 }, customers: { $sum: { $cond: [{ $gt: ["$orderCount", 0] }, 1, 0] } }, revenue: { $sum: "$lifetimeValue" } } },
    { $sort: { contacts: -1 } },
  ]);
  return { ...meta(r), rows: rows.map((x) => ({ source: x._id, contacts: x.contacts, customers: x.customers, conversion: +(x.customers / x.contacts).toFixed(3), revenue: Math.round(x.revenue) })) };
}

export async function funnel() {
  const rows = await Contact.aggregate([{ $match: { mergedInto: null } }, { $group: { _id: "$lifecycleStage", n: { $sum: 1 } } }]);
  const order = ["subscriber", "lead", "mql", "sql", "opportunity", "customer", "evangelist", "other"];
  const by = new Map(rows.map((x) => [x._id, x.n]));
  return { stages: [...order.filter((s) => by.has(s) || ["subscriber", "lead", "mql", "sql", "customer"].includes(s)).map((s) => ({ stage: s, contacts: by.get(s) ?? 0 })), ...rows.filter((x) => !order.includes(x._id)).map((x) => ({ stage: String(x._id), contacts: x.n }))] };
}

/** Win rate, average deal size and sales cycle of deals closed in the range, plus open pipeline value. */
export async function sales(q) {
  const r = range(q);
  const [closed, open, owners] = await Promise.all([
    Deal.aggregate([{ $match: { status: { $in: ["won", "lost"] }, closedAt: { $gte: r.from, $lt: r.to } } }, { $group: { _id: "$status", n: { $sum: 1 }, value: { $sum: "$value" }, cycleMs: { $avg: { $subtract: ["$closedAt", "$createdAt"] } } } }]),
    Deal.aggregate([{ $match: { status: "open" } }, { $group: { _id: null, n: { $sum: 1 }, value: { $sum: "$value" } } }]),
    Deal.aggregate([{ $match: { status: "won", closedAt: { $gte: r.from, $lt: r.to } } }, { $group: { _id: "$ownerId", deals: { $sum: 1 }, value: { $sum: "$value" } } }, { $sort: { value: -1 } }, { $limit: 10 }, { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } }, { $project: { deals: 1, value: 1, name: { $first: "$u.name" } } }]),
  ]);
  const g = (s) => closed.find((x) => x._id === s) ?? { n: 0, value: 0, cycleMs: 0 };
  const won = g("won"), lost = g("lost");
  return { ...meta(r), won: won.n, lost: lost.n, wonValue: Math.round(won.value), winRate: won.n + lost.n ? +(won.n / (won.n + lost.n)).toFixed(3) : 0, avgDealSize: won.n ? Math.round(won.value / won.n) : 0, avgCycleDays: won.n ? +(won.cycleMs / DAY).toFixed(1) : 0, openDeals: open[0]?.n ?? 0, openValue: Math.round(open[0]?.value ?? 0), leaderboard: owners.map((o) => ({ ownerId: o._id && String(o._id), name: o.name ?? "Unassigned", deals: o.deals, value: Math.round(o.value) })) };
}

export async function support(q) {
  const r = range(q);
  const [[s], byStatus] = await Promise.all([
    Ticket.aggregate([{ $match: { createdAt: { $gte: r.from, $lt: r.to } } }, { $group: { _id: null, created: { $sum: 1 }, solved: { $sum: { $cond: [{ $ne: ["$resolvedAt", null] }, 1, 0] } }, frtMs: { $avg: { $cond: [{ $ne: ["$firstRespondedAt", null] }, { $subtract: ["$firstRespondedAt", "$createdAt"] }, null] } }, resMs: { $avg: { $cond: [{ $ne: ["$resolvedAt", null] }, { $subtract: ["$resolvedAt", "$createdAt"] }, null] } }, frtBreach: { $sum: { $cond: ["$breached.firstResponse", 1, 0] } }, resBreach: { $sum: { $cond: ["$breached.resolution", 1, 0] } } } }]),
    Ticket.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const x = s ?? { created: 0, solved: 0 };
  return { ...meta(r), created: x.created, solved: x.solved, avgFirstResponseMinutes: x.frtMs ? Math.round(x.frtMs / 60_000) : null, avgResolutionHours: x.resMs ? +(x.resMs / 3_600_000).toFixed(1) : null, slaBreaches: { firstResponse: x.frtBreach ?? 0, resolution: x.resBreach ?? 0 }, open: Object.fromEntries(byStatus.map((b) => [b._id, b.n])) };
}

export async function activityReport(q) {
  const r = range(q);
  const rows = await Activity.aggregate([{ $match: { type: { $in: ["call", "meeting", "email", "note", "task"] }, createdAt: { $gte: r.from, $lt: r.to } } }, { $group: { _id: "$type", n: { $sum: 1 } } }]);
  return { ...meta(r), byType: Object.fromEntries(rows.map((x) => [x._id, x.n])) };
}

const meta = (r) => ({ from: r.from.toISOString(), to: r.to.toISOString(), group: r.group });

/** The home dashboard in one call: current period vs the equally long period before it. */
export async function dashboard(q) {
  const r = range(q);
  const span = r.to - r.from;
  const prev = { from: new Date(r.from - span), to: r.from, group: r.group };
  const [rev, prevRev, growth, prevGrowth, sale, support_, funnel_] = await Promise.all([revenue(r), revenue(prev), contactsGrowth(r), contactsGrowth(prev), sales(r), support(r), funnel()]);
  const delta = (a, b) => (b ? +((a - b) / b).toFixed(3) : null);
  return {
    ...meta(r),
    kpis: {
      revenue: { value: rev.totals.revenue, previous: prevRev.totals.revenue, change: delta(rev.totals.revenue, prevRev.totals.revenue) },
      orders: { value: rev.totals.orders, previous: prevRev.totals.orders, change: delta(rev.totals.orders, prevRev.totals.orders) },
      newContacts: { value: growth.total, previous: prevGrowth.total, change: delta(growth.total, prevGrowth.total) },
      openPipeline: { value: sale.openValue, deals: sale.openDeals },
      winRate: { value: sale.winRate },
      openTickets: { value: (support_.open.open ?? 0) + (support_.open.pending ?? 0) + (support_.open.on_hold ?? 0) },
    },
    revenueSeries: rev.series, contactSeries: growth.series, funnel: funnel_.stages, leaderboard: sale.leaderboard,
  };
}

// ---------- export ----------

const REPORTS = { revenue, contacts: contactsGrowth, sources, sales, support, activity: activityReport };
export const REPORT_NAMES = Object.keys(REPORTS);

/** Turns any report into flat rows for CSV/PDF: the series or rows if there are any, else the key figures. */
export async function tabular(name, q) {
  const fn = REPORTS[name];
  if (!fn) throw new BadRequestError(`Unknown report. Use one of: ${REPORT_NAMES.join(", ")}`);
  const d = await fn(q);
  const rows = d.series ?? d.rows ?? d.leaderboard;
  const scalars = Object.entries(d).filter(([k, v]) => !["from", "to", "group"].includes(k) && (typeof v === "number" || typeof v === "string" || v === null));
  const flat = d.totals ? Object.entries(d.totals) : scalars;
  return { name, meta: { from: d.from, to: d.to }, rows: rows?.length ? rows : null, figures: flat.map(([k, v]) => ({ metric: k, value: v })) };
}

/** CSV with a spreadsheet-formula guard: cells starting with = + - @ are prefixed so Excel won't run them. */
export function toCsv(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v) => {
    let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}
