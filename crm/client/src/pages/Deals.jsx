import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Plus, AlertTriangle, Briefcase, GripVertical } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Bars, Button, Card, CardHead, Empty, ErrorState, Field, Modal, PageHeader, Segmented, Select, SkeletonRows, Skeleton, Stat, Table, Time } from "../components/ui.jsx";
import { useTeam, teamName } from "../components/pickers.jsx";
import { openDrawer } from "../store/index.js";
import { useAuth } from "../lib/auth.js";
import { cx, day, humanize, money } from "../lib/format.js";

export default function Deals() {
  const dispatch = useDispatch(); const send = useSend(); const { canWrite } = useAuth(); const team = useTeam();
  const [sp, setSp] = useSearchParams();
  const pipes = useGet("/deals/pipelines", undefined, { tag: "Pipelines" });
  const [pid, setPid] = useState(null); const [view, setView] = useState("board");
  const pls = pipes.data?.data ?? [];
  const pipeline = pls.find((p) => p.id === pid) ?? pls.find((p) => p.isDefault) ?? pls[0];
  const pipelineId = pipeline?.id;
  const board = useGet("/deals/board", { pipelineId }, { tag: "Deals", skip: !pipelineId });
  const forecast = useGet("/deals/forecast", { pipelineId }, { tag: "Deals", skip: !pipelineId || view !== "forecast" });
  const analytics = useGet("/deals/analytics/stages", { pipelineId }, { tag: "Deals", skip: !pipelineId || view !== "forecast" });
  const list = useGet("/deals", { pipelineId, status: "open", limit: 100 }, { tag: "Deals", skip: !pipelineId || view !== "table" });
  const [lostFor, setLostFor] = useState(null);
  useEffect(() => { if (sp.get("new") && pipelineId) { dispatch(openDrawer({ kind: "deal", defaults: { pipelineId } })); sp.delete("new"); setSp(sp, { replace: true }); } }, [sp, pipelineId, dispatch, setSp]);

  const move = async (deal, toStage, lostReason) => {
    const target = board.data.data.columns.find((c) => c.stage.id === toStage);
    if (target.stage.kind === "lost" && !lostReason) { setLostFor({ deal, toStage }); return; }
    const recipe = (d) => { const from = d.data.columns.find((c) => c.deals.some((x) => x.id === deal.id)); const to = d.data.columns.find((c) => c.stage.id === toStage); if (!from || !to || from === to) return; from.deals = from.deals.filter((x) => x.id !== deal.id); from.count--; from.value -= deal.value; to.deals.unshift({ ...deal, stageId: toStage }); to.count++; to.value += deal.value; };
    try { await send({ url: `/deals/${deal.id}/move`, body: { stageId: toStage, ...(lostReason && { lostReason }) }, invalidates: ["Deals", "Reports", "Timeline"], optimistic: { url: "/deals/board", params: { pipelineId }, recipe } }); if (target.stage.kind === "won") toast.success("Deal won"); } catch (e) { toast.error(e.message); }
  };
  const total = board.data?.data?.columns.reduce((a, c) => ({ v: a.v + (c.stage.kind === "open" ? c.value : 0), w: a.w + (c.stage.kind === "open" ? c.weighted : 0), n: a.n + (c.stage.kind === "open" ? c.count : 0) }), { v: 0, w: 0, n: 0 });

  return (
    <>
      <PageHeader eyebrow="Relationships" title="Deals" help="A deal is a sale you might win. Drag a card to the next column as it moves forward. A warning icon means it has not moved for too long. Board shows the stages, Table is a plain list, and Forecast estimates what you are likely to earn." sub={total ? `${total.n} open · ${money(total.v)} pipeline · ${money(total.w)} weighted` : undefined} actions={<>
        {pls.length > 1 && <div className="w-40"><Select aria-label="Pipeline" value={pipelineId ?? ""} onChange={(e) => setPid(e.target.value)}>{pls.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>}
        <Segmented label="View" value={view} onChange={setView} options={[{ key: "board", label: "Board" }, { key: "table", label: "Table" }, { key: "forecast", label: "Forecast" }]} />
        {canWrite && <Button variant="primary" icon={Plus} onClick={() => dispatch(openDrawer({ kind: "deal", defaults: { pipelineId } }))}>New deal</Button>}
      </>} />
      {(pipes.error || board.error) ? <ErrorState error={pipes.error ?? board.error} retry={board.refetch} /> : null}
      {view === "board" && (!board.data ? <div className="flex gap-3 overflow-x-auto">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-96 w-72 shrink-0" />)}</div> : (
        <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-4 sm:-mx-6 sm:px-6">
          {board.data.data.columns.map((col) => <Column key={col.stage.id} col={col} stages={board.data.data.columns.map((c) => c.stage)} rotDays={board.data.data.pipeline.rotDays} team={team} canWrite={canWrite} onMove={move} onOpen={(d) => dispatch(openDrawer({ kind: "deal", id: d.id }))} onAdd={() => dispatch(openDrawer({ kind: "deal", defaults: { pipelineId, stageId: col.stage.id } }))} />)}
        </div>))}
      {view === "table" && <Card><Table loading={list.isLoading} rows={list.data?.data} onRow={(d) => dispatch(openDrawer({ kind: "deal", id: d.id }))} empty={<Empty icon={Briefcase} title="No open deals" body="Create one to start tracking revenue." />} cols={[
        { key: "t", label: "Deal", render: (d) => <b>{d.title}</b> }, { key: "v", label: "Value", className: "tnum", render: (d) => money(d.value) },
        { key: "s", label: "Stage", render: (d) => <Badge tone="clay">{pipeline?.stages.find((s) => s.id === d.stageId)?.name}</Badge> }, { key: "o", label: "Owner", render: (d) => teamName(team, d.ownerId) },
        { key: "c", label: "Expected close", render: (d) => day(d.expectedCloseDate) }, { key: "e", label: "In stage", render: (d) => <Time value={d.stageEnteredAt} /> }]} /></Card>}
      {view === "forecast" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHead title="Forecast by expected close month" sub="Weighted by each stage's win probability" />{!forecast.data ? <SkeletonRows rows={3} /> : <>
            <div className="grid grid-cols-3 divide-x divide-line border-b border-line"><Stat label="Pipeline" value={money(forecast.data.data.total)} /><Stat label="Weighted" value={money(forecast.data.data.weighted)} /><Stat label="Open deals" value={forecast.data.data.count} /></div>
            <div className="p-4"><Bars rows={forecast.data.data.months.map((m) => ({ label: m.month, value: m.value, w: m.weighted }))} format={money} />
              <ul className="mt-3 space-y-1 text-xs text-ink-soft">{forecast.data.data.months.map((m) => <li key={m.month} className="flex justify-between"><span>{m.month} · {m.count} deals</span><span className="tnum">weighted {money(m.weighted)}</span></li>)}</ul></div></>}</Card>
          <Card><CardHead title="Time in each stage" sub="Average days a deal spends before moving on" />{!analytics.data ? <SkeletonRows rows={4} /> : <div className="p-4"><Bars rows={analytics.data.data.map((s) => ({ label: s.name, value: Math.round((s.avgDays ?? s.avgCurrentDays ?? 0) * 10) / 10 }))} format={(v) => `${v}d`} />
            <table className="ledger mt-3"><thead><tr><th>Stage</th><th>Now</th><th>Ever</th><th>Avg now</th></tr></thead><tbody>{analytics.data.data.map((s) => <tr key={s.stageId}><td data-label="Stage">{s.name}</td><td data-label="Now" className="tnum">{s.current}</td><td data-label="Ever" className="tnum">{s.visits}</td><td data-label="Avg now" className="tnum">{s.avgCurrentDays ?? "-"}d</td></tr>)}</tbody></table></div>}</Card>
        </div>)}
      {lostFor && <LostModal pipeline={board.data?.data.pipeline} onClose={() => setLostFor(null)} onSubmit={async (reason) => { await move(lostFor.deal, lostFor.toStage, reason); setLostFor(null); }} />}
    </>
  );
}

function Column({ col, stages, rotDays, team, canWrite, onMove, onOpen, onAdd }) {
  const [over, setOver] = useState(false);
  const kind = col.stage.kind;
  return (
    <section aria-label={`${col.stage.name}, ${col.count} deals`} onDragOver={(e) => { if (canWrite) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); try { const d = JSON.parse(e.dataTransfer.getData("application/x-deal")); if (d.stageId !== col.stage.id) onMove(d, col.stage.id); } catch { /* not a deal */ } }}
      className={cx("flex max-h-[calc(100vh-230px)] min-h-[320px] w-[288px] shrink-0 flex-col rounded-xl border bg-ink/[0.025] transition-colors", over ? "border-clay bg-clay/6" : "border-line")}>
      <header className="flex items-start justify-between gap-2 px-3.5 pb-2 pt-3"><div><h2 className="flex items-center gap-2 font-display text-[13px] font-semibold">{col.stage.name}{kind !== "open" && <Badge tone={kind === "won" ? "ok" : "bad"}>{kind}</Badge>}</h2><p className="tnum mt-0.5 text-xs text-ink-soft">{col.count} · {money(col.value)}{kind === "open" && col.stage.probability ? ` · ${col.stage.probability}%` : ""}</p></div>{canWrite && kind === "open" && <button aria-label={`Add deal to ${col.stage.name}`} onClick={onAdd} className="grid size-7 place-items-center rounded text-ink-soft hover:bg-ink/6 hover:text-ink"><Plus className="size-4" /></button>}</header>
      <ul className="flex-1 space-y-2 overflow-y-auto px-2.5 pb-3">
        {col.deals.map((d) => { const idle = Math.floor((Date.now() - new Date(d.stageEnteredAt)) / 864e5); const rot = kind === "open" && idle > rotDays; return (
          <li key={d.id}><article draggable={canWrite} onDragStart={(e) => e.dataTransfer.setData("application/x-deal", JSON.stringify(d))} className={cx("group rounded-lg border bg-white p-3 text-[13px] shadow-[0_1px_0_var(--line)] transition-shadow hover:shadow-md", rot ? "border-warn/50" : "border-line")}>
            <button onClick={() => onOpen(d)} className="block w-full text-left"><div className="flex items-start gap-1.5">{canWrite && <GripVertical aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink-soft/50 group-hover:text-ink-soft" />}<span className="font-medium leading-snug">{d.title}</span></div>
              <p className="tnum mt-1.5 font-display text-[15px] font-semibold">{money(d.value)}</p>
              <p className="mt-1.5 flex items-center justify-between text-xs text-ink-soft"><span>{teamName(team, d.ownerId) || "Unassigned"}</span><span className={cx("inline-flex items-center gap-1", rot && "font-medium text-warn")}>{rot && <AlertTriangle aria-label="Rotting" className="size-3" />}{idle}d</span></p></button>
            {canWrite && <label className="sr-only" htmlFor={`mv-${d.id}`}>Move {d.title} to stage</label>}
            {canWrite && <select id={`mv-${d.id}`} value={col.stage.id} onChange={(e) => onMove(d, e.target.value)} className="mt-2 hidden h-7 w-full rounded border border-line bg-white px-1 text-xs [@media(hover:none)]:block" aria-label={`Move ${d.title}`}>{stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
          </article></li>); })}
        {!col.deals.length && <li className="px-2 py-8 text-center text-xs text-ink-soft">{canWrite ? "Drop a deal here" : "No deals"}</li>}
      </ul>
    </section>
  );
}

function LostModal({ pipeline, onClose, onSubmit }) {
  const [r, setR] = useState(pipeline?.lostReasons?.[0] ?? ""); const [busy, setBusy] = useState(false);
  return <Modal title="Why was this deal lost?" width="max-w-sm" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} disabled={!r} onClick={async () => { setBusy(true); await onSubmit(r); }}>Mark as lost</Button></>}><Field label="Reason"><Select value={r} onChange={(e) => setR(e.target.value)}>{(pipeline?.lostReasons ?? []).map((x) => <option key={x}>{x}</option>)}</Select></Field></Modal>;
}
void humanize;
