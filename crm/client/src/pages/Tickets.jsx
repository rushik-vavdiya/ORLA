import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Plus, LifeBuoy, ArrowLeft, Lock, AlertTriangle, Send, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, CardHead, Empty, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, SkeletonRows, Table, Tabs, Textarea, Time, Check_, useDebounced } from "../components/ui.jsx";
import { Pager, usePager } from "../components/Pager.jsx";
import { ContactPicker, OwnerSelect, useTeam, teamName } from "../components/pickers.jsx";
import { useAuth } from "../lib/auth.js";
import { cx, dateTime, fullName, humanize } from "../lib/format.js";

const STATUSES = ["open", "pending", "on_hold", "solved", "closed"]; const PRIORITIES = ["low", "normal", "high", "urgent"];
const PTONE = { low: "neutral", normal: "neutral", high: "warn", urgent: "bad" }; const STONE = { open: "clay", pending: "warn", on_hold: "neutral", solved: "ok", closed: "neutral" };

function Sla({ t }) {
  const parts = [["First reply", t.sla?.firstResponse], ["Resolve", t.sla?.resolution]].filter(([, s]) => s && s.state !== "met" && s.state !== "none");
  if (!parts.length) return <span className="text-ink-soft">-</span>;
  return <div className="space-y-0.5 text-xs">{parts.map(([l, s]) => <p key={l} className={cx("flex items-center gap-1", s.state === "breached" ? "font-medium text-bad" : s.remainingMinutes < 60 ? "text-warn" : "text-ink-soft")}>{s.state === "breached" && <AlertTriangle className="size-3" />}{l}: {s.state === "breached" ? "overdue" : s.remainingMinutes >= 60 ? `${Math.round(s.remainingMinutes / 60)}h left` : `${s.remainingMinutes}m left`}</p>)}</div>;
}

export default function Tickets() {
  const { id } = useParams();
  return id ? <TicketView id={id} /> : <TicketList />;
}

function TicketList() {
  const nav = useNavigate(); const { canWrite } = useAuth(); const team = useTeam();
  const [sp, setSp] = useSearchParams();
  const [status, setStatus] = useState("open"); const [priority, setPriority] = useState(""); const [assignee, setAssignee] = useState(""); const [q, setQ] = useState(""); const [breached, setBreached] = useState(false);
  const [modal, setModal] = useState(!!sp.get("new"));
  useEffect(() => { if (sp.get("new")) { sp.delete("new"); setSp(sp, { replace: true }); } }, [sp, setSp]);
  const dq = useDebounced(q.trim());
  const params = { ...(status !== "all" && { status }), ...(priority && { priority }), ...(assignee && { assigneeId: assignee }), ...(dq && { q: dq }), ...(breached && { breached: "true" }) };
  const pager = usePager(JSON.stringify(params));
  const counts = useGet("/tickets/counts", undefined, { tag: "Tickets" });
  const list = useGet("/tickets", { ...params, limit: 25, cursor: pager.cursor }, { tag: "Tickets" });
  return (
    <>
      <PageHeader eyebrow="Everyday" title="Support" help="Customer questions and problems. Every ticket has a deadline (called an SLA), so answer before the clock runs out. Internal notes are only visible to your team, never to the customer." sub="Every request with a clock on it." actions={canWrite && <Button variant="primary" icon={Plus} onClick={() => setModal(true)}>New ticket</Button>} />
      <Card>
        <Tabs className="px-2" value={status} onChange={setStatus} tabs={[...STATUSES.map((s) => ({ key: s, label: humanize(s), count: counts.data?.data?.[s] })), { key: "all", label: "All" }]} />
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-48 flex-1"><Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" /><Input aria-label="Search tickets" className="pl-8" placeholder="Search subject" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="w-32"><Select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">Any priority</option>{PRIORITIES.map((p) => <option key={p} value={p}>{humanize(p)}</option>)}</Select></div>
          <div className="w-40"><Select aria-label="Assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}><option value="">Anyone</option><option value="me">Assigned to me</option><option value="unassigned">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></div>
          <Check_ checked={breached} onChange={setBreached} label="SLA breached" />
        </div>
        {list.error ? <ErrorState error={list.error} retry={list.refetch} /> : <Table loading={list.isLoading} rows={list.data?.data} onRow={(t) => nav(`/tickets/${t.id}`)} empty={<Empty icon={LifeBuoy} title="No tickets here" body="Contact-form messages and API-created tickets show up in this list." />} cols={[
          { key: "n", label: "#", className: "tnum", render: (t) => `#${t.number}` }, { key: "s", label: "Subject", render: (t) => <b>{t.subject}</b> },
          { key: "st", label: "Status", render: (t) => <Badge tone={STONE[t.status]}>{humanize(t.status)}</Badge> }, { key: "p", label: "Priority", render: (t) => <Badge tone={PTONE[t.priority]}>{humanize(t.priority)}</Badge> },
          { key: "sla", label: "SLA", render: (t) => <Sla t={t} /> }, { key: "a", label: "Assignee", render: (t) => teamName(team, t.assigneeId) || <span className="text-ink-soft">Unassigned</span> }, { key: "u", label: "Updated", render: (t) => <Time value={t.lastMessageAt ?? t.updatedAt} /> }]} />}
        <Pager pager={pager} nextCursor={list.data?.nextCursor} loading={list.isFetching} />
      </Card>
      {modal && <NewTicket onClose={() => setModal(false)} onCreated={(t) => nav(`/tickets/${t.id}`)} />}
    </>
  );
}

function NewTicket({ onClose, onCreated }) {
  const send = useSend(); const [v, setV] = useState({ subject: "", description: "", priority: "normal", contactId: "", assigneeId: "" }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const save = async () => { setBusy(true); setErrs({}); try { const r = await send({ url: "/tickets", body: { subject: v.subject, ...(v.description && { description: v.description }), priority: v.priority, ...(v.contactId && { contactId: v.contactId }), ...(v.assigneeId && { assigneeId: v.assigneeId }) }, invalidates: ["Tickets"] }); toast.success(`Ticket #${r.data.number} created`); onClose(); onCreated(r.data); } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((d) => [d.path, d.message]))) : toast.error(e.message); } finally { setBusy(false); } };
  return <Modal title="New ticket" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Create ticket</Button></>}><div className="space-y-3"><Field label="Subject" error={errs.subject}><Input value={v.subject} onChange={set("subject")} autoFocus /></Field><Field label="Contact"><ContactPicker value={v.contactId} onChange={(x) => setV({ ...v, contactId: x })} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Priority"><Select value={v.priority} onChange={set("priority")}>{PRIORITIES.map((p) => <option key={p} value={p}>{humanize(p)}</option>)}</Select></Field><Field label="Assign to"><OwnerSelect value={v.assigneeId} onChange={(x) => setV({ ...v, assigneeId: x })} allowNone /></Field></div><Field label="Details"><Textarea rows={4} value={v.description} onChange={set("description")} /></Field></div></Modal>;
}

function TicketView({ id }) {
  const { canWrite } = useAuth(); const send = useSend(); const team = useTeam();
  const q = useGet(`/tickets/${id}`, undefined, { tag: "Tickets" }); const canned = useGet("/tickets/canned", undefined, { tag: "Tickets" });
  const t = q.data?.data; const contact = useGet(`/contacts/${t?.contactId}`, undefined, { tag: "Contact", skip: !t?.contactId });
  const [body, setBody] = useState(""); const [internal, setInternal] = useState(false); const [setStatus, setSetStatus] = useState(""); const [busy, setBusy] = useState(false);
  if (q.error) return <ErrorState error={q.error} retry={q.refetch} />;
  if (!t) return <div className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64" /></div>;
  const patch = (b, msg) => send({ url: `/tickets/${id}`, method: "PATCH", body: b, invalidates: ["Tickets", "Reports"], optimistic: { url: `/tickets/${id}`, recipe: (d) => Object.assign(d.data, b) } }).then(() => toast.success(msg ?? "Saved")).catch((e) => toast.error(e.message));
  const reply = async (e) => { e.preventDefault(); setBusy(true); try { await send({ url: `/tickets/${id}/reply`, body: { body: body.trim(), internal, ...(setStatus && { status: setStatus }) }, invalidates: ["Tickets", "Threads"] }); setBody(""); setSetStatus(""); toast.success(internal ? "Note added" : "Reply sent"); } catch (er) { toast.error(er.message); } finally { setBusy(false); } };
  return (
    <>
      <Link to="/tickets" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink-soft hover:text-ink"><ArrowLeft className="size-4" />Tickets</Link>
      <header className="mb-5"><p className="eyebrow">Ticket #{t.number} · {humanize(t.channel ?? "api")}</p><h1 className="font-editorial text-[34px] leading-tight">{t.subject}</h1></header>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <Card><ol className="divide-y divide-line">{t.messages.map((m) => (
            <li key={m.id} className={cx("p-4", m.kind === "internal" && "bg-warn/8")}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-ink-soft"><span className="flex items-center gap-2 font-medium text-ink">{m.authorName ?? humanize(m.kind)}{m.kind === "internal" && <Badge tone="warn"><Lock className="mr-1 size-3" />Internal note</Badge>}{m.kind === "customer" && <Badge>Customer</Badge>}</span><span>{dateTime(m.createdAt)}</span></div>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{m.body}</p></li>))}</ol></Card>
          {canWrite && <Card><form onSubmit={reply} className="p-4"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div className="flex gap-1" role="group" aria-label="Reply type"><Button size="sm" variant={!internal ? "primary" : "secondary"} aria-pressed={!internal} onClick={() => setInternal(false)}>Reply to customer</Button><Button size="sm" variant={internal ? "primary" : "secondary"} aria-pressed={internal} icon={Lock} onClick={() => setInternal(true)}>Internal note</Button></div>
            {canned.data?.data?.length > 0 && <div className="w-48"><Select aria-label="Canned reply" value="" onChange={(e) => { const c = canned.data.data.find((x) => x.id === e.target.value); if (c) setBody((b) => (b ? b + "\n\n" : "") + c.body); }}><option value="">Insert canned reply...</option>{canned.data.data.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></div>}</div>
            <Textarea aria-label="Message" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder={internal ? "Only your team can see this." : contact.data?.data ? `Reply to ${fullName(contact.data.data)}. They receive it by email.` : "Write a reply"} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><div className="w-44"><Select aria-label="Set status after sending" value={setStatus} onChange={(e) => setSetStatus(e.target.value)}><option value="">Keep status</option>{STATUSES.map((s) => <option key={s} value={s}>Set to {humanize(s)}</option>)}</Select></div><Button type="submit" variant="primary" icon={Send} loading={busy} disabled={!body.trim()}>{internal ? "Add note" : "Send reply"}</Button></div></form></Card>}
        </div>
        <aside className="space-y-4">
          <Card><CardHead title="Details" /><dl className="space-y-3 p-4 text-[13px]">
            <div><dt className="eyebrow mb-1">Status</dt><dd><Select aria-label="Status" value={t.status} disabled={!canWrite} onChange={(e) => patch({ status: e.target.value }, "Status updated")}>{STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></dd></div>
            <div><dt className="eyebrow mb-1">Priority</dt><dd><Select aria-label="Priority" value={t.priority} disabled={!canWrite} onChange={(e) => patch({ priority: e.target.value }, "Priority updated")}>{PRIORITIES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></dd></div>
            <div><dt className="eyebrow mb-1">Assignee</dt><dd><OwnerSelect value={t.assigneeId ?? ""} disabled={!canWrite} allowNone onChange={(x) => patch({ assigneeId: x || null }, "Assignee updated")} /></dd></div>
            <div><dt className="eyebrow mb-1">SLA</dt><dd><Sla t={t} />{!t.sla && <span className="text-ink-soft">None</span>}{t.breached?.firstResponse && <p className="text-xs text-bad">First reply target was missed.</p>}{t.breached?.resolution && <p className="text-xs text-bad">Resolution target was missed.</p>}</dd></div>
          </dl></Card>
          {contact.data?.data && <Card><CardHead title="Customer" /><div className="space-y-1 p-4 text-[13px]"><Link className="font-medium text-clay hover:underline" to={`/contacts/${t.contactId}`}>{fullName(contact.data.data)}</Link><p className="text-ink-soft">{contact.data.data.email}</p><p className="tnum text-ink-soft">{contact.data.data.orderCount} orders</p></div></Card>}
        </aside>
      </div>
    </>
  );
}
