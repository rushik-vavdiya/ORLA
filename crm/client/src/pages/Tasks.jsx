import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Phone, CalendarDays, CheckSquare, Plus, RotateCcw, Repeat, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, CardHead, Empty, ErrorState, IconButton, PageHeader, Segmented, SkeletonRows, Time, Confirm } from "../components/ui.jsx";
import TaskForm from "../components/TaskForm.jsx";
import { OwnerSelect, useTeam, teamName } from "../components/pickers.jsx";
import { useAuth } from "../lib/auth.js";
import { cx, dateTime } from "../lib/format.js";

const ICON = { task: CheckSquare, call: Phone, meeting: CalendarDays };

function TaskRow({ t, team, onEdit, onDelete }) {
  const send = useSend(); const { canWrite } = useAuth();
  const done = !!t.doneAt; const late = !done && t.dueAt && new Date(t.dueAt) < new Date();
  const I = ICON[t.type] ?? CheckSquare;
  const toggle = () => send({ url: `/activities/${t.id}/${done ? "reopen" : "complete"}`, invalidates: ["Tasks", "Timeline"] }).then(() => !done && toast.success("Marked done")).catch((e) => toast.error(e.message));
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
      <button disabled={!canWrite} aria-label={done ? `Reopen ${t.title}` : `Complete ${t.title}`} aria-pressed={done} onClick={toggle} className={cx("grid size-5 shrink-0 place-items-center rounded border transition-colors", done ? "border-ok bg-ok text-white" : "border-ink/30 hover:border-clay")}>{done && <Check className="size-3.5" />}</button>
      <I aria-hidden className="size-4 shrink-0 text-ink-soft" />
      <div className="min-w-0 flex-1"><p className={cx("truncate font-medium", done && "text-ink-soft line-through")}>{t.title}</p><p className="truncate text-xs text-ink-soft">{t.contactId && <Link className="hover:text-clay hover:underline" to={`/contacts/${t.contactId}`}>View contact</Link>}{t.contactId && " · "}{teamName(team, t.assigneeId)}{t.recurrence && <span className="ml-2 inline-flex items-center gap-1"><Repeat className="size-3" />{t.recurrence.freq}</span>}</p></div>
      <span className={cx("hidden shrink-0 text-xs sm:block", late && "font-medium text-bad")} title={dateTime(t.dueAt)}>{late && "Overdue "}<Time value={t.dueAt} /></span>
      {canWrite && <><IconButton label="Edit" icon={Pencil} className="!size-8" onClick={() => onEdit(t)} /><IconButton label="Delete" icon={Trash2} className="!size-8" onClick={() => onDelete(t)} /></>}
    </li>
  );
}

export default function Tasks() {
  const { canWrite, user } = useAuth(); const team = useTeam(); const send = useSend();
  const [view, setView] = useState("today"); const [who, setWho] = useState("me"); const [modal, setModal] = useState(null);
  const today = useGet("/activities/today", undefined, { tag: "Tasks" });
  const list = useGet("/activities", { type: "task", status: "open", ...(who === "me" ? { assigneeId: "me" } : who ? { assigneeId: who } : {}), limit: 200 }, { tag: "Tasks", skip: view !== "all" });
  const done = useGet("/activities", { type: "task", status: "done", ...(who === "me" ? { assigneeId: "me" } : {}), limit: 30 }, { tag: "Tasks", skip: view !== "done" });
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; });
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const cal = useGet("/activities", { from: month.toISOString(), to: monthEnd.toISOString(), limit: 200 }, { tag: "Tasks", skip: view !== "calendar" });
  const row = (t) => <TaskRow key={t.id} t={t} team={team} onEdit={(x) => setModal({ edit: x })} onDelete={(x) => setModal({ del: x })} />;
  const T = today.data?.data;
  return (
    <>
      <PageHeader eyebrow="Relationships" title="Tasks" help="Your to-do list: calls, meetings and follow-ups, each linked to a person. Today shows what is due now, Calendar shows the month, and ticking a task off removes it from your list." sub="Calls, meetings and to-dos in one place." actions={<>
        <Segmented label="View" value={view} onChange={setView} options={[{ key: "today", label: "Today" }, { key: "all", label: "All open" }, { key: "calendar", label: "Calendar" }, { key: "done", label: "Done" }]} />
        {canWrite && <Button variant="primary" icon={Plus} onClick={() => setModal({})}>New</Button>}
      </>} />
      {view === "today" && (today.error ? <ErrorState error={today.error} retry={today.refetch} /> : !T ? <SkeletonRows /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHead title="Overdue" sub={`${T.counts.overdue} to catch up on`} />{T.overdue.length ? <ul className="divide-y divide-line">{T.overdue.map(row)}</ul> : <Empty title="Nothing overdue" />}</Card>
          <Card><CardHead title="Due today" sub={`${T.counts.today} tasks`} />{T.today.length ? <ul className="divide-y divide-line">{T.today.map(row)}</ul> : <Empty title="Nothing due today" />}</Card>
          {(T.reminders?.length > 0 || T.upcoming?.length > 0) && <Card className="lg:col-span-2"><CardHead title="Coming up" />{<ul className="divide-y divide-line">{[...(T.reminders ?? []), ...(T.upcoming ?? [])].map(row)}</ul>}</Card>}
        </div>))}
      {view === "all" && <Card><CardHead title="All open tasks" action={<div className="w-44"><Select2 who={who} setWho={setWho} user={user} /></div>} />{list.isLoading ? <SkeletonRows /> : list.data?.data?.length ? <ul className="divide-y divide-line">{list.data.data.map(row)}</ul> : <Empty title="No open tasks" body="Create a task to keep a follow-up from slipping." />}</Card>}
      {view === "done" && <Card><CardHead title="Recently completed" />{done.isLoading ? <SkeletonRows /> : done.data?.data?.length ? <ul className="divide-y divide-line">{done.data.data.map(row)}</ul> : <Empty title="Nothing completed yet" />}</Card>}
      {view === "calendar" && <Calendar month={month} setMonth={setMonth} items={cal.data?.data ?? []} loading={cal.isLoading} onPick={(t) => setModal({ edit: t })} />}
      {modal && !modal.del && <TaskForm edit={modal.edit} onClose={() => setModal(null)} />}
      {modal?.del && <Confirm danger title="Delete this task?" body={`"${modal.del.title}" will be removed.`} confirm="Delete" onClose={() => setModal(null)} onConfirm={async () => { await send({ url: `/activities/${modal.del.id}`, method: "DELETE", invalidates: ["Tasks", "Timeline"] }); toast.success("Deleted"); }} />}
    </>
  );
}
function Select2({ who, setWho, user }) { return <OwnerSelect value={who === "me" ? user?.id : who} onChange={(x) => setWho(x === user?.id ? "me" : x)} allowNone noneLabel="Everyone" />; }

function Calendar({ month, setMonth, items, loading, onPick }) {
  const first = new Date(month); const pad = (first.getDay() + 6) % 7; const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((pad + days) / 7) * 7 }, (_, i) => { const n = i - pad + 1; return n >= 1 && n <= days ? new Date(month.getFullYear(), month.getMonth(), n) : null; });
  const byDay = useMemo(() => { const m = {}; for (const t of items) { const d = t.dueAt ?? t.occurredAt; if (!d) continue; const k = new Date(d).toDateString(); (m[k] ??= []).push(t); } return m; }, [items]);
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <Card>
      <CardHead title={month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })} action={<div className="flex gap-1"><IconButton label="Previous month" icon={ChevronLeft} onClick={() => shift(-1)} /><IconButton label="Next month" icon={ChevronRight} onClick={() => shift(1)} /></div>} />
      {loading ? <SkeletonRows /> : <>
        <div className="grid grid-cols-7 border-b border-line text-center text-[11px] uppercase tracking-wider text-ink-soft">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2">{d}</div>)}</div>
        <div className="grid grid-cols-7">{cells.map((d, i) => { const its = d ? byDay[d.toDateString()] ?? [] : []; const isToday = d?.toDateString() === new Date().toDateString(); return (
          <div key={i} className={cx("min-h-[84px] border-b border-r border-line p-1.5 text-xs [&:nth-child(7n)]:border-r-0", !d && "bg-ink/3")}>
            {d && <><span className={cx("tnum mb-1 grid size-5 place-items-center rounded-full", isToday && "bg-clay text-white")}>{d.getDate()}</span>
              {its.slice(0, 3).map((t) => <button key={t.id} onClick={() => onPick(t)} className={cx("mb-0.5 block w-full truncate rounded px-1 py-0.5 text-left", t.doneAt ? "bg-ok/12 text-ok line-through" : "bg-clay/12 text-clay")}>{t.title}</button>)}
              {its.length > 3 && <span className="text-ink-soft">+{its.length - 3} more</span>}</>}
          </div>); })}</div></>}
    </Card>
  );
}
void Badge; void RotateCcw;
