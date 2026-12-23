import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Mail, Plus, Pencil, Trash2, FileText, Eye } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, CardHead, Confirm, Empty, ErrorState, Field, Input, Modal, PageHeader, Segmented, SkeletonRows, Textarea, Time, Skeleton } from "../components/ui.jsx";
import SafeHtml from "../components/SafeHtml.jsx";
import { ComposeEmail } from "./ContactProfile.jsx";
import { useAuth } from "../lib/auth.js";
import { cx, dateTime, fullName } from "../lib/format.js";

export default function Inbox() {
  const [tab, setTab] = useState("threads");
  return (
    <>
      <PageHeader eyebrow="More tools" title="Email inbox" help="Every email sent to or received from customers, grouped into conversations. Templates are reusable messages you can drop into any email." sub="Every email sent to or received from a contact, grouped into conversations." actions={<Segmented label="Section" value={tab} onChange={setTab} options={[{ key: "threads", label: "Conversations" }, { key: "templates", label: "Templates" }]} />} />
      {tab === "threads" ? <Threads /> : <Templates />}
    </>
  );
}

function Threads() {
  const [sel, setSel] = useState(null);
  const q = useGet("/emails/threads", { limit: 50 }, { tag: "Threads", poll: 30000 });
  const rows = q.data?.data;
  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card className={cx("overflow-hidden", sel && "hidden lg:block")}>
        {q.error ? <ErrorState error={q.error} retry={q.refetch} /> : q.isLoading ? <SkeletonRows rows={8} /> : !rows?.length ? <Empty icon={Mail} title="No conversations" body="Emails you send from a contact's page, and replies to them, appear here." /> : (
          <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto">{rows.map((t) => (
            <li key={t.threadId}><button onClick={() => setSel(t)} aria-current={sel?.threadId === t.threadId} className={cx("block w-full px-4 py-3 text-left hover:bg-ink/4", sel?.threadId === t.threadId && "bg-clay/8")}>
              <div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium">{t.lastDirection === "in" ? <ArrowDownLeft aria-label="Received" className="size-3.5 shrink-0 text-clay" /> : <ArrowUpRight aria-label="Sent" className="size-3.5 shrink-0 text-ink-soft" />}<span className="truncate">{t.subject}</span></span><Time value={t.lastAt} /></div>
              <p className="mt-0.5 truncate text-xs text-ink-soft">{t.snippet}</p>
              <p className="mt-1 flex gap-2 text-[11px] text-ink-soft">{t.count} message{t.count > 1 ? "s" : ""}{t.inbound > 0 && <Badge tone="clay">{t.inbound} received</Badge>}{t.opens > 0 && <span className="inline-flex items-center gap-0.5"><Eye className="size-3" />{t.opens}</span>}</p>
            </button></li>))}</ul>)}
      </Card>
      <div className={cx(!sel && "hidden lg:block")}>{sel ? <Thread t={sel} onBack={() => setSel(null)} /> : <Card><Empty title="Select a conversation" body="Pick one from the list to read it and reply." /></Card>}</div>
    </div>
  );
}

function Thread({ t, onBack }) {
  const { canSend } = useAuth(); const [reply, setReply] = useState(false);
  const q = useGet(`/emails/threads/${t.threadId}`, undefined, { tag: "Threads" });
  const contact = useGet(`/contacts/${t.contactId}`, undefined, { tag: "Contact", skip: !t.contactId });
  return (
    <Card>
      <CardHead title={t.subject} sub={contact.data?.data ? <Link className="text-clay hover:underline" to={`/contacts/${t.contactId}`}>{fullName(contact.data.data)}</Link> : undefined} action={<div className="flex gap-2"><Button className="lg:hidden" size="sm" onClick={onBack}>Back</Button>{canSend && contact.data?.data && <Button size="sm" variant="primary" icon={Mail} onClick={() => setReply(true)}>Reply</Button>}</div>} />
      {q.isLoading ? <SkeletonRows rows={4} /> : <ol className="divide-y divide-line">{q.data?.data?.map((m) => (
        <li key={m.id} className="p-4"><div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft"><span className="flex items-center gap-2"><Badge tone={m.direction === "in" ? "clay" : "neutral"}>{m.direction === "in" ? "Received" : "Sent"}</Badge>{m.direction === "in" ? m.from : `to ${m.to}`}</span><span title={dateTime(m.createdAt)}>{dateTime(m.createdAt)}{m.openCount > 0 && ` · opened ${m.openCount}x`}{m.status === "failed" && " · failed"}</span></div>
          <SafeHtml html={m.bodyHtml ?? `<pre style="white-space:pre-wrap;font:inherit">${(m.bodyText ?? "").replace(/</g, "&lt;")}</pre>`} height={Math.min(420, 120 + (m.bodyText?.length ?? 200) / 2)} title={`Message from ${m.from}`} /></li>))}</ol>}
      {reply && contact.data?.data && <ComposeEmail contact={contact.data.data} threadId={t.threadId} subject={t.subject.startsWith("Re:") ? t.subject : `Re: ${t.subject}`} onClose={() => setReply(false)} />}
    </Card>
  );
}

function Templates() {
  const { canSend } = useAuth(); const send = useSend();
  const q = useGet("/emails/templates", undefined, { tag: "Templates" }); const [m, setM] = useState(null);
  return (
    <Card>
      <CardHead title="Email templates" sub="Reusable messages for emails, campaigns and automations. Use {{firstName|there}} to personalise." action={canSend && <Button size="sm" variant="primary" icon={Plus} onClick={() => setM({})}>New template</Button>} />
      {q.isLoading ? <SkeletonRows /> : !q.data?.data?.length ? <Empty icon={FileText} title="No templates" action={canSend && <Button variant="primary" onClick={() => setM({})}>New template</Button>} /> :
        <ul className="grid gap-px bg-line sm:grid-cols-2">{q.data.data.map((t) => <li key={t.id} className="flex items-start justify-between gap-3 bg-white p-4"><div className="min-w-0"><p className="font-medium">{t.name}</p><p className="truncate text-xs text-ink-soft">{t.subject}</p></div>{canSend && <div className="flex shrink-0 gap-1"><Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${t.name}`} onClick={() => setM({ edit: t })} /><Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${t.name}`} onClick={() => setM({ del: t })} /></div>}</li>)}</ul>}
      {m && !m.del && <TemplateEditor t={m.edit} onClose={() => setM(null)} />}
      {m?.del && <Confirm danger title="Delete template?" body={`"${m.del.name}" is removed. Automations that use it will need another template.`} confirm="Delete" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/emails/templates/${m.del.id}`, method: "DELETE", invalidates: ["Templates"] }); toast.success("Template deleted"); }} />}
    </Card>
  );
}
function TemplateEditor({ t, onClose }) {
  const send = useSend(); const [v, setV] = useState({ name: t?.name ?? "", subject: t?.subject ?? "", bodyHtml: t?.bodyHtml ?? "<p>Hello {{firstName|there}},</p>\n<p></p>" }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const save = async () => { setBusy(true); setErrs({}); try { await send({ url: t ? `/emails/templates/${t.id}` : "/emails/templates", method: t ? "PATCH" : "POST", body: v, invalidates: ["Templates"] }); toast.success("Template saved"); onClose(); } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((d) => [d.path, d.message]))) : toast.error(e.message); } finally { setBusy(false); } };
  return <Modal title={t ? "Edit template" : "New template"} width="max-w-2xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save</Button></>}><div className="space-y-3"><Field label="Name" error={errs.name}><Input value={v.name} onChange={set("name")} autoFocus /></Field><Field label="Subject" error={errs.subject}><Input value={v.subject} onChange={set("subject")} /></Field><Field label="HTML body" error={errs.bodyHtml}><Textarea rows={9} className="font-mono text-xs" value={v.bodyHtml} onChange={set("bodyHtml")} /></Field><div><p className="eyebrow mb-1.5">Preview</p><SafeHtml html={v.bodyHtml.replace(/\{\{\s*(\w+)\|([^}]*)\}\}/g, "$2")} height={150} title="Template preview" /></div></div></Modal>;
}
void Skeleton;
