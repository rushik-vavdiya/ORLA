import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useGet } from "../api/api.js";
import { Bars, Card, CardHead, Empty, ErrorState, LineChart, PageHeader, Segmented, Skeleton, Stat, Time } from "../components/ui.jsx";
import { money, num, pct, humanize, fullName } from "../lib/format.js";
import { openDrawer } from "../store/index.js";
import { useAuth } from "../lib/auth.js";
import { GettingStarted, NeedsAttention } from "../components/GettingStarted.jsx";

const RANGES = [{ key: 7, label: "7 days" }, { key: 30, label: "30 days" }, { key: 90, label: "90 days" }];

export default function Dashboard() {
  const { user } = useAuth(); const dispatch = useDispatch();
  const [days, setDays] = useState(30);
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const dash = useGet("/reports/dashboard", { from, group: days > 45 ? "week" : "day" }, { tag: "Reports" });
  const today = useGet("/activities/today", undefined, { tag: "Tasks" });
  const rot = useGet("/deals/rotting", undefined, { tag: "Deals" });
  const home = useGet("/home", undefined, { tag: "Reports", poll: 60000 });
  const funnel = useGet("/reports/funnel", undefined, { tag: "Reports" });
  const d = dash.data?.data; const k = d?.kpis;
  const hour = new Date().getHours();
  return (
    <>
      <PageHeader help="This is your home page. The list on the left side tells you what needs a person today, the numbers show how the business is doing, and the checklist helps you finish setting up. Click any line to go straight to where you can act on it." eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} title={`${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, ${user?.name?.split(" ")[0]}`} sub="Revenue, pipeline and what needs you today." actions={<Segmented label="Date range" options={RANGES} value={days} onChange={setDays} />} />
      <div className="mb-5 grid gap-5 lg:grid-cols-3"><NeedsAttention data={home.data?.data} money={money} /><GettingStarted data={home.data?.data} /></div>
      {dash.error ? <ErrorState error={dash.error} retry={dash.refetch} /> : (
        <Card className="mb-5 grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-3 xl:grid-cols-6 [&>*]:bg-white">
          {!k ? Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-2 bg-white p-4"><Skeleton className="h-3 w-16" /><Skeleton className="h-7 w-24" /></div>) : <>
            <Stat label="Revenue" value={money(k.revenue.value)} delta={k.revenue.change} sub="vs previous" />
            <Stat label="Orders" value={num(k.orders.value)} delta={k.orders.change} sub="vs previous" />
            <Stat label="New contacts" value={num(k.newContacts.value)} />
            <Stat label="Open pipeline" value={money(k.openPipeline.value)} sub={`${k.openPipeline.deals} deals`} />
            <Stat label="Win rate" value={k.winRate.value == null ? "-" : pct(k.winRate.value)} />
            <Stat label="Open tickets" value={num(k.openTickets.value)} />
          </>}
        </Card>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardHead title="Revenue" sub={`Net of refunds, last ${days} days`} /><div className="p-4">{d ? <LineChart data={d.revenueSeries} y="revenue" format={money} /> : <Skeleton className="h-40" />}</div></Card>
        <Card><CardHead title="Contact funnel" sub="Where everyone stands today" /><div className="p-4">{funnel.data ? <Bars rows={funnel.data.data.stages.map((s) => ({ label: humanize(s.stage), value: s.contacts }))} /> : <Skeleton className="h-32" />}</div></Card>
        <Card>
          <CardHead title="Today" sub={today.data ? `${today.data.data.counts.overdue} overdue, ${today.data.data.counts.today} due today` : undefined} action={<Link to="/tasks" className="inline-flex items-center gap-1 text-xs text-clay hover:underline">All tasks <ArrowRight className="size-3" /></Link>} />
          {!today.data ? <div className="space-y-3 p-4"><Skeleton /><Skeleton /></div> : (() => {
            const rows = [...today.data.data.overdue.map((t) => ({ ...t, late: true })), ...today.data.data.today];
            return rows.length ? <ul className="divide-y divide-line">{rows.slice(0, 6).map((t) => <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"><span className="truncate">{t.title}</span><span className={t.late ? "shrink-0 text-bad" : "shrink-0"}><Time value={t.dueAt} /></span></li>)}</ul> : <Empty title="Nothing due" body="Your day is clear." />;
          })()}
        </Card>
        <Card className="lg:col-span-2">
          <CardHead title="Deals going cold" sub="Not moved in longer than the pipeline allows" action={<Link to="/deals" className="inline-flex items-center gap-1 text-xs text-clay hover:underline">Pipeline <ArrowRight className="size-3" /></Link>} />
          {!rot.data ? <div className="space-y-3 p-4"><Skeleton /><Skeleton /></div> : !rot.data.data.length ? <Empty title="Nothing is rotting" body="Every open deal has moved recently." /> :
            <ul className="divide-y divide-line">{rot.data.data.slice(0, 6).map((x) => <li key={x.id}><button onClick={() => dispatch(openDrawer({ kind: "deal", id: x.id }))} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] hover:bg-ink/4"><AlertTriangle aria-hidden className="size-4 shrink-0 text-warn" /><span className="min-w-0 flex-1 truncate">{x.title}</span><span className="tnum shrink-0">{money(x.value)}</span><span className="tnum w-20 shrink-0 text-right text-ink-soft">{Math.floor((Date.now() - new Date(x.stageEnteredAt)) / 864e5)}d in stage</span></button></li>)}</ul>}
        </Card>
      </div>
    </>
  );
}
void fullName;
