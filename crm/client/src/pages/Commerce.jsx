import { useState } from "react";
import { RefreshCw, ShoppingBag } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useGet, useSend } from "../api/api.js";
import { Badge, Bars, Button, Card, CardHead, Empty, ErrorState, PageHeader, Skeleton, SkeletonRows, Stat, Table, Tabs, Time } from "../components/ui.jsx";
import { Pager, usePager } from "../components/Pager.jsx";
import { useAuth } from "../lib/auth.js";
import { cx, day, humanize, money, num, pct } from "../lib/format.js";

const SEG_TONE = { Champions: "ok", Loyal: "ok", "Potential loyalists": "clay", "New customers": "clay", "At risk": "warn", "Cannot lose them": "bad", Hibernating: "neutral", Lost: "bad" };
const ST = { delivered: "ok", paid: "ok", shipped: "clay", placed: "neutral", cancelled: "bad", refunded: "warn" };

export default function Commerce() {
  const [tab, setTab] = useState("overview");
  return (
    <>
      <PageHeader eyebrow="More tools" title="Store insights" help="What your store customers do: how many come back, who your best customers are (RFM scores), which carts were left behind and which products are bought together." sub="What your customers buy, how often they come back, and who is slipping away." />
      <Tabs value={tab} onChange={setTab} className="mb-5" tabs={[{ key: "overview", label: "Overview" }, { key: "rfm", label: "Customer segments" }, { key: "products", label: "Products" }, { key: "carts", label: "Carts" }, { key: "cohorts", label: "Cohorts" }, { key: "orders", label: "Orders" }]} />
      {tab === "overview" && <Overview />}{tab === "rfm" && <Rfm />}{tab === "products" && <Products />}{tab === "carts" && <Carts />}{tab === "cohorts" && <Cohorts />}{tab === "orders" && <Orders />}
    </>
  );
}

function Overview() {
  const q = useGet("/ecommerce/overview", undefined, { tag: "Commerce" }); const o = q.data?.data;
  if (q.error) return <ErrorState error={q.error} retry={q.refetch} />;
  if (!o) return <SkeletonRows />;
  const r = o.repeat;
  return <div className="space-y-5"><Card className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x"><Stat label="Repeat purchase rate" value={pct(r.repeatRate)} sub={`${r.repeatCustomers} of ${r.customers} customers`} /><Stat label="Average order" value={money(r.avgOrderValue)} sub={`${num(r.orders)} orders`} /><Stat label="Customer lifetime value" value={money(r.avgCustomerValue)} /><Stat label="Net revenue" value={money(r.revenue)} /></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card><CardHead title="Customers by segment" sub="Recency, frequency and spend" /><div className="p-4"><Bars rows={o.rfm.segments.map((s) => ({ label: s.segment, value: s.customers }))} /></div></Card><Card><CardHead title="Frequently bought together" sub="Pairs that appear in the same order" /><Affinity limit={6} /></Card></div></div>;
}
function Affinity({ limit }) {
  const q = useGet("/ecommerce/affinity", undefined, { tag: "Commerce" });
  if (!q.data) return <SkeletonRows rows={4} />;
  const rows = q.data.data.slice(0, limit);
  return !rows.length ? <Empty title="Not enough orders yet" /> : <ul className="divide-y divide-line">{rows.map((p) => <li key={p.a + p.b} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"><span className="min-w-0 truncate">{p.aName} <span className="text-ink-soft">+</span> {p.bName}</span><span className="tnum shrink-0 text-ink-soft">{p.orders} orders · {pct(Math.max(p.confidenceAB, p.confidenceBA))}</span></li>)}</ul>;
}
function Rfm() {
  const { isAdmin } = useAuth(); const send = useSend(); const nav = useNavigate();
  const q = useGet("/ecommerce/rfm", undefined, { tag: "Commerce" }); const [busy, setBusy] = useState(false);
  const d = q.data?.data;
  return <Card><CardHead title="RFM segments" sub={d?.computedAt ? <>Scored <Time value={d.computedAt} /> across {d.customers} customers. Recomputed every night.</> : "Not scored yet"} action={isAdmin && <Button size="sm" icon={RefreshCw} loading={busy} onClick={async () => { setBusy(true); try { await send({ url: "/ecommerce/rfm/recompute", body: {}, invalidates: ["Commerce", "Contacts"] }); toast.success("Scores refreshed"); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }}>Recompute now</Button>} />
    {!d ? <SkeletonRows /> : <Table rows={d.segments} rowKey={(s) => s.segment} onRow={(s) => nav(`/segments`)} empty={<Empty title="No customers scored" />} cols={[{ key: "s", label: "Segment", render: (s) => <Badge tone={SEG_TONE[s.segment]}>{s.segment}</Badge> }, { key: "c", label: "Customers", className: "tnum", render: (s) => s.customers }, { key: "sh", label: "Share", className: "tnum", render: (s) => pct(s.share) }, { key: "r", label: "Revenue", className: "tnum", render: (s) => money(s.revenue) }, { key: "o", label: "Avg orders", className: "tnum", render: (s) => s.avgOrders }]} />}
    <p className="border-t border-line px-4 py-3 text-xs text-ink-soft">Build a win-back campaign: create a segment where RFM segment is "At risk", then use the Win-back preset under Automations.</p></Card>;
}
function Products() {
  const q = useGet("/ecommerce/products", undefined, { tag: "Commerce" });
  return <div className="grid gap-5 lg:grid-cols-2"><Card><CardHead title="Top products" sub="By net revenue" />{!q.data ? <SkeletonRows /> : <Table rows={q.data.data} rowKey={(p) => p.sku} empty={<Empty title="No sales yet" />} cols={[{ key: "n", label: "Product", render: (p) => <div><b>{p.name}</b><p className="text-xs text-ink-soft">{p.sku}</p></div> }, { key: "u", label: "Units", className: "tnum", render: (p) => p.units }, { key: "r", label: "Revenue", className: "tnum", render: (p) => money(p.revenue) }]} />}</Card><Card><CardHead title="Bought together" /><Affinity limit={12} /></Card></div>;
}
function Carts() {
  const q = useGet("/ecommerce/carts", undefined, { tag: "Commerce" }); const c = q.data?.data;
  if (!c) return <SkeletonRows />;
  return <Card><CardHead title="Cart recovery" sub="A cart is abandoned after a quiet hour (configurable in Settings)" /><div className="grid grid-cols-2 divide-line sm:grid-cols-5 sm:divide-x"><Stat label="Active" value={c.active} /><Stat label="Abandoned" value={c.abandoned} sub={money(c.abandonedValue)} /><Stat label="Recovered" value={c.recovered} sub={money(c.recoveredValue)} /><Stat label="Converted" value={c.converted} /><Stat label="Recovery rate" value={pct(c.recoveryRate)} /></div><p className="border-t border-line px-4 py-3 text-xs text-ink-soft">Turn on the Abandoned cart recovery preset under Automations to email people automatically.</p></Card>;
}
function Cohorts() {
  const q = useGet("/ecommerce/cohorts", undefined, { tag: "Commerce" });
  if (!q.data) return <SkeletonRows />;
  const rows = q.data.data; const max = Math.max(...rows.map((r) => r.retention.length), 1);
  if (!rows.length) return <Card><Empty title="No cohorts yet" body="Cohorts appear once customers have placed orders in different months." /></Card>;
  return <Card><CardHead title="Retention by first-order month" sub="Share of each cohort that ordered again in month N" /><div className="overflow-x-auto p-4"><table className="w-full border-separate border-spacing-1 text-center text-xs"><thead><tr><th className="px-2 text-left font-medium text-ink-soft">Cohort</th><th className="font-medium text-ink-soft">Size</th>{Array.from({ length: max }, (_, i) => <th key={i} className="font-medium text-ink-soft">M{i}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.cohort}><td className="px-2 text-left font-medium">{r.cohort}</td><td className="tnum text-ink-soft">{r.size}</td>{Array.from({ length: max }, (_, i) => { const v = r.retention[i]; return <td key={i} className="tnum rounded" style={v == null ? undefined : { background: `color-mix(in srgb, var(--clay) ${Math.round(v * 100)}%, transparent)`, color: v > 0.55 ? "#fff" : "var(--ink)" }} title={v == null ? "" : `${pct(v)} of ${r.size}`}>{v == null ? "" : Math.round(v * 100)}</td>; })}</tr>)}</tbody></table></div></Card>;
}
function Orders() {
  const nav = useNavigate(); const [status, setStatus] = useState("");
  const pager = usePager(status); const q = useGet("/orders", { limit: 25, cursor: pager.cursor, ...(status && { status }) }, { tag: "Orders" });
  return <Card><div className="flex items-center gap-2 border-b border-line p-3"><select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-md border border-line bg-white px-2 text-[13px]"><option value="">All statuses</option>{["placed", "paid", "shipped", "delivered", "cancelled", "refunded"].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</select></div>
    <Table loading={q.isLoading} rows={q.data?.data} onRow={(o) => nav(`/contacts/${o.contactId}`)} empty={<Empty icon={ShoppingBag} title="No orders" body="Orders arrive through the API from your store." />} cols={[{ key: "n", label: "Order", render: (o) => <b>{o.number}</b> }, { key: "d", label: "Placed", render: (o) => day(o.placedAt) }, { key: "s", label: "Status", render: (o) => <Badge tone={ST[o.status]}>{humanize(o.status)}</Badge> }, { key: "i", label: "Items", render: (o) => <span className="line-clamp-1">{o.items.map((i) => `${i.qty} x ${i.name}`).join(", ")}</span> }, { key: "t", label: "Total", className: "tnum", render: (o) => money(o.total, o.currency) }, { key: "net", label: "Counted", className: "tnum", render: (o) => (o.counts ? money(o.net) : <span className="text-ink-soft">not counted</span>) }]} />
    <Pager pager={pager} nextCursor={q.data?.nextCursor} loading={q.isFetching} /></Card>;
}
void Skeleton; void cx;
