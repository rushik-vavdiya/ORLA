import { useState } from "react";
import { Plus, Send, Pause, Play, Trash2, Mail, FlaskConical } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, Confirm, Empty, ErrorState, Field, Input, Modal, PageHeader, Select, Table, Textarea, Time, Check_, Stat } from "../components/ui.jsx";
import SafeHtml from "../components/SafeHtml.jsx";
import { useAuth } from "../lib/auth.js";
import { dateTime, humanize, num, pct } from "../lib/format.js";

const TONE = { draft: "neutral", scheduled: "clay", sending: "warn", paused: "warn", sent: "ok" };
const toHtml = (t) => t.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`).join("");
const toText = (h) => h.replace(/<br\s*\/?>/g, "\n").replace(/<\/p>\s*<p>/g, "\n\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

export default function Campaigns() {
  const { canSend } = useAuth(); const send = useSend();
  const q = useGet("/campaigns", undefined, { tag: "Campaigns", poll: 15000 });
  const [modal, setModal] = useState(null);
  const act = (c, what) => send({ url: `/campaigns/${c.id}/${what}`, body: {}, invalidates: ["Campaigns"] }).then(() => toast.success(what === "send" ? "Sending started" : humanize(what) + "d")).catch((e) => toast.error(e.message));
  return (
    <>
      <PageHeader eyebrow="Email" title="Email campaigns" help="One email sent to many people. Pick a segment, write the message, then send now or schedule it. Only people who agreed to marketing receive it, and every email carries an unsubscribe link." sub="One-off emails to a segment. Only people who agreed to marketing are included." actions={canSend && <Button variant="primary" icon={Plus} onClick={() => setModal({})}>New campaign</Button>} />
      <Card>{q.error ? <ErrorState error={q.error} retry={q.refetch} /> : <Table loading={q.isLoading} rows={q.data?.data} onRow={(c) => setModal({ view: c })} empty={<Empty icon={Mail} title="No campaigns yet" body="Write a message, pick a segment, send a test to yourself, then send." action={canSend && <Button variant="primary" onClick={() => setModal({})}>New campaign</Button>} />} cols={[
        { key: "n", label: "Campaign", render: (c) => <div><b>{c.name}</b><p className="text-xs text-ink-soft">{c.subject}</p></div> }, { key: "s", label: "Status", render: (c) => <Badge tone={TONE[c.status]}>{humanize(c.status)}</Badge> },
        { key: "r", label: "Recipients", className: "tnum", render: (c) => (c.recipientCount ? num(c.recipientCount) : "-") }, { key: "d", label: "When", render: (c) => (c.finishedAt ? <Time value={c.finishedAt} /> : c.scheduledAt ? dateTime(c.scheduledAt) : <Time value={c.createdAt} />) },
        { key: "a", label: "", render: (c) => canSend && <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>{c.status === "draft" && <Button size="sm" icon={Send} onClick={() => setModal({ confirmSend: c })}>Send</Button>}{c.status === "sending" && <Button size="sm" icon={Pause} onClick={() => act(c, "pause")}>Pause</Button>}{c.status === "paused" && <Button size="sm" icon={Play} onClick={() => act(c, "resume")}>Resume</Button>}{c.status === "draft" && <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${c.name}`} onClick={() => setModal({ del: c })} />}</div> }]} />}</Card>
      {modal && !modal.view && !modal.del && !modal.confirmSend && <Editor onClose={() => setModal(null)} />}
      {modal?.view && <Detail id={modal.view.id} onClose={() => setModal(null)} />}
      {modal?.confirmSend && <Confirm title="Send this campaign?" body={`"${modal.confirmSend.name}" goes to everyone in the segment who has agreed to marketing email and has not unsubscribed. You can pause while it sends.`} confirm="Send now" onClose={() => setModal(null)} onConfirm={() => act(modal.confirmSend, "send")} />}
      {modal?.del && <Confirm danger title="Delete this draft?" body="The draft is removed." confirm="Delete" onClose={() => setModal(null)} onConfirm={async () => { await send({ url: `/campaigns/${modal.del.id}`, method: "DELETE", invalidates: ["Campaigns"] }); toast.success("Deleted"); }} />}
    </>
  );
}

function Editor({ onClose }) {
  const send = useSend(); const segs = useGet("/segments", undefined, { tag: "Segments" }); const tpl = useGet("/emails/templates", undefined, { tag: "Templates" });
  const [v, setV] = useState({ name: "", subject: "", body: "", segmentId: "", requireConsent: true, test: "" }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const save = async (andTest) => {
    setBusy(true); setErrs({});
    try {
      const r = await send({ url: "/campaigns", body: { name: v.name, subject: v.subject, bodyHtml: toHtml(v.body || " "), segmentId: v.segmentId, requireConsent: v.requireConsent }, invalidates: ["Campaigns"] });
      if (andTest) { await send({ url: `/campaigns/${r.data.id}/test`, body: { to: v.test } }); toast.success(`Test sent to ${v.test}`); } else toast.success("Draft saved");
      onClose();
    } catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); }
  };
  return <Modal title="New campaign" width="max-w-2xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button icon={FlaskConical} disabled={!v.test || !v.name || !v.subject || !v.segmentId} loading={busy} onClick={() => save(true)}>Save and send test</Button><Button variant="primary" loading={busy} onClick={() => save(false)}>Save draft</Button></>}>
    <div className="space-y-3">
      <Field label="Name" error={errs.name} hint="Only you see this."><Input value={v.name} onChange={set("name")} autoFocus /></Field>
      <Field label="Segment" error={errs.segmentId}><Select value={v.segmentId} onChange={set("segmentId")}><option value="">Choose a segment...</option>{segs.data?.data?.map((s) => <option key={s.id} value={s.id}>{s.name} ({num(s.cachedCount)})</option>)}</Select></Field>
      <Field label="Start from a template"><Select value="" onChange={(e) => { const t = tpl.data?.data?.find((x) => x.id === e.target.value); if (t) setV({ ...v, subject: t.subject, body: toText(t.bodyHtml) }); }}><option value="">None</option>{tpl.data?.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
      <Field label="Subject" error={errs.subject}><Input value={v.subject} onChange={set("subject")} /></Field>
      <Field label="Message" error={errs.bodyHtml} hint="Personalise with {{firstName|there}}. An unsubscribe link is added automatically."><Textarea rows={8} value={v.body} onChange={set("body")} /></Field>
      <Check_ checked={v.requireConsent} onChange={(x) => setV({ ...v, requireConsent: x })} label="Only send to contacts who agreed to marketing (recommended)" />
      <Field label="Send a test to"><Input type="email" value={v.test} onChange={set("test")} placeholder="you@yourshop.com" /></Field>
    </div></Modal>;
}

function Detail({ id, onClose }) {
  const q = useGet(`/campaigns/${id}`, undefined, { tag: "Campaigns", poll: 10000 }); const c = q.data?.data; const s = c?.stats;
  return <Modal title={c?.name ?? "Campaign"} width="max-w-2xl" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Close</Button>}>
    {!c ? <div className="skeleton h-24" /> : <div className="space-y-4"><div className="flex items-center gap-2"><Badge tone={TONE[c.status]}>{humanize(c.status)}</Badge><span className="text-[13px] text-ink-soft">{c.subject}</span></div>
      {s ? <div className="grid grid-cols-2 divide-x divide-y divide-line rounded-lg border border-line sm:grid-cols-4 sm:divide-y-0"><Stat label="Recipients" value={num(s.total)} /><Stat label="Delivered" value={num(s.sent)} sub={s.failed ? `${s.failed} failed` : undefined} /><Stat label="Opened" value={s.sent ? pct(s.opened / s.sent) : "-"} sub={`${s.opened} people`} /><Stat label="Clicked" value={s.sent ? pct(s.clicked / s.sent) : "-"} sub={`${s.unsubscribed} unsubscribed`} /></div> : null}
      <SafeHtml html={c.bodyHtml} height={240} title="Campaign message" /></div>}
  </Modal>;
}
