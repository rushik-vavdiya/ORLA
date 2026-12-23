import { useState } from "react";
import { Plus, Trash2, Send, RotateCw, History } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Confirm, Empty, Field, Input, Modal, SkeletonRows, Table, Tabs, Time, Check_ } from "../../components/ui.jsx";
import { Pager, usePager } from "../../components/Pager.jsx";
import { SecretShown } from "./Keys.jsx";
import { humanize } from "../../lib/format.js";

export default function Webhooks() {
  const [tab, setTab] = useState("endpoints");
  return <Card><Tabs className="px-2" value={tab} onChange={setTab} tabs={[{ key: "endpoints", label: "Endpoints" }, { key: "deliveries", label: "Delivery log" }]} />{tab === "endpoints" ? <Endpoints /> : <Deliveries />}</Card>;
}

function Endpoints() {
  const send = useSend(); const q = useGet("/webhooks", undefined, { tag: "Webhooks" }); const [m, setM] = useState(null);
  const act = (w, path, ok, extra = {}) => send({ url: `/webhooks/${w.id}${path}`, body: {}, invalidates: ["Webhooks"], ...extra }).then((r) => { toast.success(ok); return r; }).catch((e) => toast.error(e.message));
  return <>
    <CardHead title="Webhook endpoints" sub="We POST a signed JSON event to your URL when something happens. Failed deliveries retry with backoff." action={<Button size="sm" variant="primary" icon={Plus} onClick={() => setM({ edit: {} })}>Add endpoint</Button>} />
    {q.isLoading ? <SkeletonRows /> : <Table rows={q.data?.data} empty={<Empty title="No endpoints" body="Add a URL to receive events such as order.placed or contact.created." />} cols={[
      { key: "u", label: "URL", render: (w) => <div className="min-w-0"><b className="break-all">{w.url}</b><p className="text-xs text-ink-soft">{w.events.includes("*") ? "All events" : `${w.events.length} event${w.events.length > 1 ? "s" : ""}`} · secret ...{w.secretLast4}</p></div> },
      { key: "s", label: "Status", render: (w) => (w.active ? (w.consecutiveFailures ? <Badge tone="warn">{w.consecutiveFailures} failures</Badge> : <Badge tone="ok">Active</Badge>) : <Badge tone="bad">Disabled</Badge>) },
      { key: "a", label: "", render: (w) => <div className="flex flex-wrap justify-end gap-1"><Button size="sm" icon={Send} onClick={() => act(w, "/test", "Test event queued")}>Test</Button><Button size="sm" onClick={() => setM({ edit: w })}>Edit</Button><Button size="sm" variant="ghost" icon={RotateCw} aria-label="Rotate secret" onClick={() => setM({ rotate: w })} /><Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${w.url}`} onClick={() => setM({ del: w })} /></div> }]} />}
    {m?.edit && <Editor w={m.edit.id ? m.edit : null} onClose={() => setM(null)} onSecret={(s) => setM({ secret: s })} />}
    {m?.secret && <SecretShown title="Signing secret" secret={m.secret} note="Use it to verify the X-Orla-Signature header on every request. The SDK's webhooks helper does this for you." onClose={() => setM(null)} />}
    {m?.rotate && <Confirm title="Rotate the signing secret?" body="A new secret is generated and the old one stops being used for new deliveries. Update your server straight away." confirm="Rotate" onClose={() => setM(null)} onConfirm={async () => { const r = await send({ url: `/webhooks/${m.rotate.id}/rotate-secret`, body: {}, invalidates: ["Webhooks"] }); setM({ secret: r.secret }); }} />}
    {m?.del && <Confirm danger title="Delete this endpoint?" body="Events stop being sent to it. Past delivery records are kept." confirm="Delete" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/webhooks/${m.del.id}`, method: "DELETE", invalidates: ["Webhooks"] }); toast.success("Endpoint deleted"); }} />}
  </>;
}
function Editor({ w, onClose, onSecret }) {
  const send = useSend(); const ev = useGet("/webhooks/events", undefined, { tag: "Webhooks" }); const events = ev.data?.data ?? [];
  const [v, setV] = useState({ url: w?.url ?? "https://", description: w?.description ?? "", events: w?.events ?? ["*"], active: w?.active ?? true }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const all = v.events.includes("*"); const tog = (e) => setV({ ...v, events: v.events.includes(e) ? v.events.filter((x) => x !== e) : [...v.events, e] });
  const save = async () => { setBusy(true); setErrs({}); try { const body = { url: v.url, description: v.description || undefined, events: v.events, active: v.active }; if (w) { await send({ url: `/webhooks/${w.id}`, method: "PATCH", body, invalidates: ["Webhooks"] }); toast.success("Saved"); onClose(); } else { const r = await send({ url: "/webhooks", body, invalidates: ["Webhooks"] }); onSecret(r.secret); } } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((d) => [d.path, d.message]))) : toast.error(e.message); } finally { setBusy(false); } };
  return <Modal title={w ? "Edit endpoint" : "Add endpoint"} width="max-w-xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save endpoint</Button></>}><div className="space-y-4">
    <Field label="Endpoint URL" error={errs.url} hint="Must be https and publicly reachable."><Input type="url" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} autoFocus /></Field>
    <Field label="Description (optional)"><Input value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
    <fieldset><legend className="mb-1.5 text-xs font-medium">Events</legend>{errs.events && <p role="alert" className="text-xs text-bad">{errs.events}</p>}<Check_ checked={all} onChange={(x) => setV({ ...v, events: x ? ["*"] : [] })} label="Send everything" /><div className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto sm:grid-cols-2">{!all && events.map((e) => <Check_ key={e} checked={v.events.includes(e)} onChange={() => tog(e)} label={<code className="text-xs">{e}</code>} />)}</div></fieldset>
    <Check_ checked={v.active} onChange={(x) => setV({ ...v, active: x })} label="Active" /></div></Modal>;
}
const DTONE = { success: "ok", failed: "warn", dead: "bad", pending: "neutral" };
function Deliveries() {
  const send = useSend(); const [status, setStatus] = useState(""); const pager = usePager(status);
  const q = useGet("/webhooks/deliveries", { limit: 25, cursor: pager.cursor, ...(status && { status }) }, { tag: "Webhooks", poll: 10000 });
  return <><div className="flex items-center gap-2 border-b border-line p-3"><select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-md border border-line bg-white px-2 text-[13px]"><option value="">All</option>{["success", "failed", "dead", "pending"].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</select></div>
    <Table loading={q.isLoading} rows={q.data?.data} empty={<Empty icon={History} title="No deliveries yet" body="They appear as soon as an event is sent." />} cols={[{ key: "e", label: "Event", render: (d) => <code className="text-xs">{d.type}</code> }, { key: "s", label: "Status", render: (d) => <Badge tone={DTONE[d.status]}>{humanize(d.status)}</Badge> }, { key: "c", label: "Response", className: "tnum", render: (d) => d.responseStatus ?? d.lastStatus ?? "-" }, { key: "a", label: "Attempts", className: "tnum", render: (d) => d.attempts }, { key: "u", label: "When", render: (d) => <Time value={d.createdAt} /> }, { key: "r", label: "", render: (d) => <Button size="sm" onClick={() => send({ url: `/webhooks/deliveries/${d.id}/resend`, body: {}, invalidates: ["Webhooks"] }).then(() => toast.success("Queued again")).catch((e) => toast.error(e.message))}>Resend</Button> }]} />
    <Pager pager={pager} nextCursor={q.data?.nextCursor} loading={q.isFetching} /></>;
}
