import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowLeft, Mail, Phone, MapPin, Sparkles, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Avatar, Badge, Button, Card, CardHead, Confirm, Empty, ErrorState, Field, Input, Modal, Select, Skeleton, Table, Tabs, Tag, Textarea, Time } from "../components/ui.jsx";
import Timeline from "../components/Timeline.jsx";
import TaskForm from "../components/TaskForm.jsx";
import { STAGES } from "../components/ContactForm.jsx";
import { OwnerSelect } from "../components/pickers.jsx";
import { viewing } from "../api/socket.js";
import { openDrawer } from "../store/index.js";
import { useAuth } from "../lib/auth.js";
import { day, fullName, humanize, money, dateTime } from "../lib/format.js";
import { useSelector } from "react-redux";

export default function ContactProfile() {
  const { id } = useParams(); const nav = useNavigate(); const send = useSend(); const dispatch = useDispatch();
  const { canWrite, canDelete, canSend, user } = useAuth();
  const c = useGet(`/contacts/${id}`, undefined, { tag: "Contact" });
  const fields = useGet("/custom-fields", undefined, { tag: "Fields" });
  const ai = useGet("/ai/status", undefined, { tag: "Ai" });
  const [tab, setTab] = useState("timeline"); const [modal, setModal] = useState(null);
  const [edit, setEdit] = useState(false); const [tagIn, setTagIn] = useState("");
  const present = useSelector((s) => s.live.presence).filter((p) => p.id !== user?.id && p.viewing?.id === id);
  useEffect(() => { viewing("contact", id); return () => viewing(null); }, [id]);

  if (c.error) return <ErrorState error={c.error} retry={c.refetch} />;
  const x = c.data?.data;
  if (!x) return <div className="space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-64" /></div>;
  const patch = async (body, msg = "Saved") => { try { await send({ url: `/contacts/${id}`, method: "PATCH", body, invalidates: ["Contact", "Contacts", "Timeline", "Segments", "Tags"], optimistic: { url: `/contacts/${id}`, recipe: (d) => { Object.assign(d.data, body); } } }); toast.success(msg); } catch (e) { toast.error(e.message); } };
  const addTag = async (e) => { e.preventDefault(); const t = tagIn.trim(); if (!t) return; setTagIn(""); await patch({ tags: [...new Set([...(x.tags ?? []), t])] }, "Tag added"); };

  return (
    <>
      <Link to="/contacts" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink-soft hover:text-ink"><ArrowLeft className="size-4" />Contacts</Link>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4"><Avatar name={fullName(x)} size={56} />
          <div><h1 className="font-editorial text-[40px] leading-none">{fullName(x)}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft"><span className="inline-flex items-center gap-1.5"><Mail className="size-3.5" />{x.email}</span>{x.phone && <span className="inline-flex items-center gap-1.5"><Phone className="size-3.5" />{x.phone}</span>}{(x.city || x.country) && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{[x.city, x.country].filter(Boolean).join(", ")}</span>}</div>
            {present.length > 0 && <p className="mt-1.5 text-xs text-clay">{present.map((p) => p.name).join(", ")} {present.length > 1 ? "are" : "is"} viewing this contact</p>}</div></div>
        <div className="flex flex-wrap gap-2">
          {canSend && <Button icon={Mail} onClick={() => setModal("email")}>Email</Button>}
          {canWrite && <Button icon={Plus} onClick={() => setModal("task")}>Task or call</Button>}
          {canWrite && <Button icon={Plus} onClick={() => dispatch(openDrawer({ kind: "deal", defaults: { contactId: id } }))}>Deal</Button>}
          {canDelete && <Button variant="danger" icon={Trash2} onClick={() => setModal("delete")}>Delete</Button>}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHead title="Details" action={canWrite && !edit && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button>} />
            {edit ? <EditForm x={x} onCancel={() => setEdit(false)} onSave={async (b) => { await patch(b); setEdit(false); }} /> : (
              <dl className="divide-y divide-line text-[13px]">
                {[["Stage", <Badge key="s" tone="clay">{humanize(x.lifecycleStage)}</Badge>], ["Owner", <OwnerName key="o" id={x.ownerId} />], ["Source", x.source], ["Lead score", x.leadScore], ["Lifetime value", money(x.lifetimeValue)], ["Orders", x.orderCount], ["RFM segment", x.rfmSegment], ["Created", day(x.createdAt)], ["Marketing", x.unsubscribed ? <Badge key="m" tone="warn">Unsubscribed</Badge> : x.consent?.marketing ? <Badge key="m" tone="ok">Consented {day(x.consent.at)}</Badge> : <Badge key="m">No consent</Badge>]].filter(([, v]) => v !== undefined && v !== "" && v !== null).map(([k, v]) => <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5"><dt className="text-ink-soft">{k}</dt><dd className="text-right">{v}</dd></div>)}
                {(fields.data?.data ?? []).filter((d) => d.entity === "contact").map((d) => x.customFields?.[d.key] !== undefined && <div key={d.id} className="flex items-center justify-between gap-4 px-4 py-2.5"><dt className="text-ink-soft">{d.label}</dt><dd className="text-right">{String(x.customFields[d.key])}</dd></div>)}
              </dl>)}
          </Card>
          <Card>
            <CardHead title="Tags" />
            <div className="p-4"><div className="flex flex-wrap gap-1.5">{x.tags?.length ? x.tags.map((t) => <Tag key={t} onRemove={canWrite ? () => patch({ tags: x.tags.filter((y) => y !== t) }, "Tag removed") : undefined}>{t}</Tag>) : <p className="text-[13px] text-ink-soft">No tags.</p>}</div>
              {canWrite && <form onSubmit={addTag} className="mt-3 flex gap-2"><Input aria-label="New tag" placeholder="Add a tag" value={tagIn} onChange={(e) => setTagIn(e.target.value)} /><Button type="submit" size="md">Add</Button></form>}</div>
          </Card>
          {ai.data?.data?.ready && <AiPanel id={id} />}
        </div>
        <Card className="min-w-0">
          <Tabs className="px-2" value={tab} onChange={setTab} tabs={[{ key: "timeline", label: "Timeline" }, { key: "orders", label: "Orders", count: x.orderCount }, { key: "deals", label: "Deals" }, { key: "tickets", label: "Tickets" }, { key: "emails", label: "Emails" }]} />
          {tab === "timeline" && <Timeline contactId={id} />}
          {tab === "orders" && <OrdersTab id={id} />}
          {tab === "deals" && <DealsTab id={id} />}
          {tab === "tickets" && <TicketsTab id={id} />}
          {tab === "emails" && <EmailsTab id={id} />}
        </Card>
      </div>
      {modal === "task" && <TaskForm defaults={{ contactId: id }} onClose={() => setModal(null)} />}
      {modal === "email" && <ComposeEmail contact={x} onClose={() => setModal(null)} />}
      {modal === "delete" && <Confirm danger title="Delete this contact?" body="The contact is removed from lists, segments and reports. This cannot be undone." confirm="Delete contact" onClose={() => setModal(null)} onConfirm={async () => { await send({ url: `/contacts/${id}`, method: "DELETE", invalidates: ["Contacts", "Segments", "Reports"] }); toast.success("Contact deleted"); nav("/contacts"); }} />}
    </>
  );
}

function OwnerName({ id }) { const t = useGet("/team", undefined, { tag: "Team" }); return t.data?.data?.find((m) => m.id === id)?.name ?? "Unassigned"; }

function EditForm({ x, onCancel, onSave }) {
  const [v, setV] = useState({ firstName: x.firstName ?? "", lastName: x.lastName ?? "", phone: x.phone ?? "", city: x.city ?? "", country: x.country ?? "", source: x.source ?? "", lifecycleStage: x.lifecycleStage, ownerId: x.ownerId ?? "", leadScore: x.leadScore, unsubscribed: !!x.unsubscribed });
  const [busy, setBusy] = useState(false); const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return <form className="space-y-3 p-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { const { ownerId, ...rest } = v; await onSave({ ...rest, leadScore: Number(v.leadScore), ...(ownerId && { ownerId }) }); } finally { setBusy(false); } }}>
    <div className="grid grid-cols-2 gap-3"><Field label="First name"><Input value={v.firstName} onChange={set("firstName")} /></Field><Field label="Last name"><Input value={v.lastName} onChange={set("lastName")} /></Field></div>
    <Field label="Phone"><Input value={v.phone} onChange={set("phone")} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="City"><Input value={v.city} onChange={set("city")} /></Field><Field label="Country"><Input value={v.country} onChange={set("country")} /></Field></div>
    <Field label="Source"><Input value={v.source} onChange={set("source")} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Stage"><Select value={v.lifecycleStage} onChange={set("lifecycleStage")}>{STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></Field><Field label="Score (0-100)"><Input type="number" min="0" max="100" value={v.leadScore} onChange={set("leadScore")} /></Field></div>
    <Field label="Owner"><OwnerSelect value={v.ownerId} onChange={(o) => setV({ ...v, ownerId: o })} allowNone /></Field>
    <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[var(--clay)]" checked={v.unsubscribed} onChange={(e) => setV({ ...v, unsubscribed: e.target.checked })} />Unsubscribed from marketing email</label>
    <div className="flex gap-2"><Button type="submit" variant="primary" icon={Check} loading={busy}>Save</Button><Button icon={X} onClick={onCancel}>Cancel</Button></div>
  </form>;
}

function AiPanel({ id }) {
  const [on, setOn] = useState(false);
  const s = useGet(`/ai/contacts/${id}/summary`, undefined, { tag: "Ai", skip: !on });
  const n = useGet(`/ai/contacts/${id}/next-action`, undefined, { tag: "Ai", skip: !on });
  return <Card><CardHead title="AI assistant" sub="Drafted from this contact's record only" />
    <div className="space-y-3 p-4 text-[13px]">{!on ? <Button icon={Sparkles} onClick={() => setOn(true)}>Summarise and suggest</Button> : <>
      <div><p className="eyebrow mb-1">Summary</p>{s.isFetching ? <Skeleton className="h-12" /> : s.error ? <p className="text-bad">{s.error.message}</p> : <p className="leading-relaxed">{s.data?.data?.summary}</p>}</div>
      <div><p className="eyebrow mb-1">Suggested next step</p>{n.isFetching ? <Skeleton className="h-8" /> : n.error ? <p className="text-bad">{n.error.message}</p> : <p className="leading-relaxed">{n.data?.data?.action ?? n.data?.data?.nextAction}</p>}</div>
      <p className="text-xs text-ink-soft">AI can be wrong. Check before you act on it.</p></>}</div></Card>;
}

const ST = { delivered: "ok", paid: "ok", shipped: "clay", placed: "neutral", cancelled: "bad", refunded: "warn" };
function OrdersTab({ id }) {
  const q = useGet("/orders", { contactId: id, limit: 50 }, { tag: "Orders" });
  return <Table loading={q.isLoading} rows={q.data?.data} empty={<Empty title="No orders" body="Orders from your store appear here." />} cols={[{ key: "n", label: "Order", render: (o) => <b>{o.number}</b> }, { key: "d", label: "Placed", render: (o) => day(o.placedAt) }, { key: "s", label: "Status", render: (o) => <Badge tone={ST[o.status]}>{humanize(o.status)}</Badge> }, { key: "i", label: "Items", render: (o) => o.items.map((i) => `${i.qty} x ${i.name}`).join(", ") }, { key: "t", label: "Total", className: "tnum", render: (o) => money(o.total, o.currency) }]} />;
}
function DealsTab({ id }) {
  const dispatch = useDispatch(); const q = useGet("/deals", { contactId: id, limit: 50 }, { tag: "Deals" });
  return <Table loading={q.isLoading} rows={q.data?.data} onRow={(d) => dispatch(openDrawer({ kind: "deal", id: d.id }))} empty={<Empty title="No deals" />} cols={[{ key: "t", label: "Deal", render: (d) => <b>{d.title}</b> }, { key: "v", label: "Value", className: "tnum", render: (d) => money(d.value) }, { key: "s", label: "Status", render: (d) => <Badge tone={d.status === "won" ? "ok" : d.status === "lost" ? "bad" : "neutral"}>{humanize(d.status)}</Badge> }, { key: "c", label: "Close", render: (d) => day(d.expectedCloseDate) }]} />;
}
function TicketsTab({ id }) {
  const nav = useNavigate(); const q = useGet("/tickets", { contactId: id, limit: 50 }, { tag: "Tickets" });
  return <Table loading={q.isLoading} rows={q.data?.data} onRow={(t) => nav(`/tickets/${t.id}`)} empty={<Empty title="No tickets" />} cols={[{ key: "n", label: "#", render: (t) => `#${t.number}` }, { key: "s", label: "Subject", render: (t) => <b>{t.subject}</b> }, { key: "st", label: "Status", render: (t) => <Badge>{humanize(t.status)}</Badge> }, { key: "u", label: "Updated", render: (t) => <Time value={t.lastMessageAt} /> }]} />;
}
function EmailsTab({ id }) {
  const q = useGet("/emails/threads", { contactId: id, limit: 30 }, { tag: "Threads" });
  return q.isLoading ? <div className="p-4"><Skeleton className="h-16" /></div> : !q.data?.data?.length ? <Empty title="No emails" body="Sent and received email shows here." /> : <ul className="divide-y divide-line">{q.data.data.map((t) => <li key={t.threadId} className="px-4 py-3 text-[13px]"><div className="flex justify-between gap-3"><b className="truncate">{t.subject}</b><Time value={t.lastAt} /></div><p className="mt-0.5 truncate text-ink-soft">{t.snippet}</p><p className="mt-1 text-xs text-ink-soft">{t.count} message{t.count > 1 ? "s" : ""}{t.opens ? `, opened ${t.opens}x` : ""}</p></li>)}</ul>;
}

export function ComposeEmail({ contact, onClose, threadId, subject: s0 = "" }) {
  const send = useSend(); const tpl = useGet("/emails/templates", undefined, { tag: "Templates" }); const ai = useGet("/ai/status", undefined, { tag: "Ai" });
  const [subject, setSubject] = useState(s0); const [body, setBody] = useState(""); const [busy, setBusy] = useState(false); const [drafting, setDrafting] = useState(false);
  const settings = useGet("/emails/settings", undefined, { tag: "Settings" });
  const html = (t) => t.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`).join("");
  const draft = async () => { setDrafting(true); try { const r = await send({ url: `/ai/contacts/${contact.id}/draft-email`, body: { intent: subject || "Follow up" } }); setSubject(r.data.subject ?? subject); setBody(String(r.data.body ?? r.data.bodyText ?? "").replace(/<[^>]+>/g, "")); } catch (e) { toast.error(e.message); } finally { setDrafting(false); } };
  return <Modal title={`Email ${fullName(contact)}`} width="max-w-xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Mail} loading={busy} disabled={!subject.trim() || !body.trim()} onClick={async () => { setBusy(true); try { await send({ url: "/emails/send", body: { contactId: contact.id, subject, bodyHtml: html(body), ...(threadId && { threadId }) }, invalidates: ["Threads", "Timeline"] }); toast.success(settings.data?.data?.mode === "capture" ? "Saved (no SMTP set, so it was not delivered)" : "Email sent"); onClose(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }}>Send</Button></>}>
    <div className="space-y-3">
      {settings.data?.data?.mode === "capture" && <p className="rounded-md bg-warn/12 px-3 py-2 text-xs text-warn">SMTP is not set up, so emails are recorded on the timeline but not delivered. Add SMTP under Settings, Email.</p>}
      <div className="flex gap-2"><div className="flex-1"><Select aria-label="Template" value="" onChange={(e) => { const t = tpl.data?.data?.find((x) => x.id === e.target.value); if (t) { setSubject(t.subject); setBody(t.bodyHtml.replace(/<br\s*\/?>/g, "\n").replace(/<\/p>\s*<p>/g, "\n\n").replace(/<[^>]+>/g, "")); } }}><option value="">Use a template...</option>{tpl.data?.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>{ai.data?.data?.ready && <Button icon={Sparkles} loading={drafting} onClick={draft}>Draft with AI</Button>}</div>
      <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
      <Field label="Message" hint="Use {{firstName}} to personalise."><Textarea rows={9} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
    </div></Modal>;
}
void dateTime;
