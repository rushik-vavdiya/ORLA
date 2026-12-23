import { useState } from "react";
import { Download, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, request } from "../api/api.js";
import { Bars, Button, Card, CardHead, ErrorState, Field, Input, LineChart, PageHeader, Select, SkeletonRows, Stat, Table, Tabs } from "../components/ui.jsx";
import { useAuth } from "../lib/auth.js";
import { download, humanize, money, num, pct } from "../lib/format.js";

const TABS = [{ key: "revenue", label: "Revenue" }, { key: "contacts", label: "Contacts" }, { key: "sources", label: "Sources" }, { key: "sales", label: "Sales" }, { key: "support", label: "Support" }, { key: "activity", label: "Activity" }];
const iso = (d) => d.toISOString().slice(0, 10);

export default function Reports() {
  const { canExport } = useAuth();
  const [tab, setTab] = useState("revenue"); const [from, setFrom] = useState(iso(new Date(Date.now() - 30 * 864e5))); const [to, setTo] = useState(iso(new Date())); const [group, setGroup] = useState("day"); const [busy, setBusy] = useState("");
  const params = { from, to: to + "T23:59:59", group };
  const q = useGet(`/reports/${tab}`, params, { tag: "Reports" }); const d = q.data?.data;
  const exp = async (format) => { setBusy(format); try { const r = await request({ url: `/reports/${tab}/export`, params: { ...params, format } }); download(r.blob, `orla-${tab}-${from}_${to}.${format}`); } catch (e) { toast.error(e.message); } finally { setBusy(""); } };
  return (
    <>
      <PageHeader eyebrow="Overview" title="Reports" help="Pick a period to see revenue, orders, sales and support results. You can download any report as CSV or PDF." sub="Pick a period, read it, take it with you." actions={canExport && <><Button icon={Download} loading={busy === "csv"} onClick={() => exp("csv")}>CSV</Button><Button icon={FileText} loading={busy === "pdf"} onClick={() => exp("pdf")}>PDF</Button></>} />
      <Card className="mb-5"><div className="flex flex-wrap items-end gap-3 p-3"><Field label="From"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="To"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field><Field label="Group by"><Select value={group} onChange={(e) => setGroup(e.target.value)}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></Select></Field>
        <div className="ml-auto flex gap-1.5">{[["7 days", 7], ["30 days", 30], ["90 days", 90], ["12 months", 365]].map(([l, n]) => <Button key={l} size="sm" variant="ghost" onClick={() => { setFrom(iso(new Date(Date.now() - n * 864e5))); setTo(iso(new Date())); setGroup(n > 120 ? "month" : n > 45 ? "week" : "day"); }}>{l}</Button>)}</div></div></Card>
      <Tabs value={tab} onChange={setTab} tabs={TABS} className="mb-5" />
      {q.error ? <ErrorState error={q.error} retry={q.refetch} /> : !d ? <SkeletonRows rows={6} /> : <Body tab={tab} d={d} />}
    </>
  );
}

function Body({ tab, d }) {
  if (tab === "revenue") return <><Card className="mb-5 grid grid-cols-3 divide-x divide-line"><Stat label="Net revenue" value={money(d.totals.revenue)} /><Stat label="Orders" value={num(d.totals.orders)} /><Stat label="Average order" value={money(d.totals.avgOrderValue)} /></Card><Card><CardHead title="Revenue over time" /><div className="p-4"><LineChart data={d.series} y="revenue" format={money} /></div></Card></>;
  if (tab === "contacts") return <><Card className="mb-5"><Stat label="New contacts" value={num(d.series.reduce((a, r) => a + r.created, 0))} sub={`${num(d.total)} contacts in total`} /></Card><Card><CardHead title="New contacts over time" /><div className="p-4"><LineChart data={d.series} y="created" /></div></Card></>;
  if (tab === "sources") return <Card><CardHead title="Where contacts come from" sub="And how many became customers" /><Table rows={d.rows} rowKey={(r) => r.source} cols={[{ key: "s", label: "Source", render: (r) => <b>{r.source}</b> }, { key: "c", label: "Contacts", className: "tnum", render: (r) => r.contacts }, { key: "cu", label: "Customers", className: "tnum", render: (r) => r.customers }, { key: "cv", label: "Conversion", className: "tnum", render: (r) => pct(r.conversion) }, { key: "r", label: "Revenue", className: "tnum", render: (r) => money(r.revenue) }]} /></Card>;
  if (tab === "sales") return <><Card className="mb-5 grid grid-cols-2 divide-line sm:grid-cols-5 sm:divide-x"><Stat label="Won" value={d.won} sub={money(d.wonValue)} /><Stat label="Lost" value={d.lost} /><Stat label="Win rate" value={d.winRate == null ? "-" : pct(d.winRate)} /><Stat label="Average deal" value={money(d.avgDealSize)} /><Stat label="Open pipeline" value={money(d.openValue)} sub={`${d.openDeals} deals`} /></Card><Card><CardHead title="Leaderboard" sub="Deals won in this period" /><Table rows={d.leaderboard} rowKey={(r) => r.ownerId ?? r.name} cols={[{ key: "n", label: "Rep", render: (r) => <b>{r.name}</b> }, { key: "d", label: "Deals won", className: "tnum", render: (r) => r.deals }, { key: "v", label: "Value", className: "tnum", render: (r) => money(r.value) }]} /></Card></>;
  if (tab === "support") return <Card className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x"><Stat label="Created" value={d.created} /><Stat label="Solved" value={d.solved} /><Stat label="First reply (avg)" value={`${d.avgFirstResponseMinutes}m`} /><Stat label="Resolution (avg)" value={`${d.avgResolutionHours}h`} sub={`${d.slaBreaches.firstResponse + d.slaBreaches.resolution} SLA breaches`} /></Card>;
  return <Card><CardHead title="Team activity" sub="Notes, calls, meetings, tasks and emails logged" /><div className="p-4"><Bars rows={Object.entries(d.byType).map(([k, v]) => ({ label: humanize(k), value: v }))} /></div></Card>;
}
