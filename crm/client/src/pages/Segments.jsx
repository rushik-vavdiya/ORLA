import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Filter, Pencil, Trash2, Users, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, Confirm, Empty, ErrorState, Field, Input, Modal, PageHeader, Segmented, SkeletonRows, Table, Time } from "../components/ui.jsx";
import FilterBuilder, { cleanFilter, emptyFilter } from "../components/FilterBuilder.jsx";
import { useAuth } from "../lib/auth.js";
import { fullName, num } from "../lib/format.js";

export default function Segments() {
  const { canWrite, canDelete } = useAuth(); const send = useSend(); const nav = useNavigate();
  const q = useGet("/segments", undefined, { tag: "Segments" });
  const [modal, setModal] = useState(null);
  return (
    <>
      <PageHeader eyebrow="More tools" title="Customer groups" help="Smart groups of customers. Set a rule, for example &quot;spent over 10,000 and lives in Mumbai&quot;, and the group keeps itself up to date. Campaigns and automations use segments to decide who to reach." sub="Groups of contacts that update themselves, or lists you curate by hand." actions={canWrite && <Button variant="primary" icon={Plus} onClick={() => setModal({})}>New segment</Button>} />
      <Card>
        {q.error ? <ErrorState error={q.error} retry={q.refetch} /> : <Table loading={q.isLoading} rows={q.data?.data} onRow={(s) => setModal({ view: s })} empty={<Empty icon={Filter} title="No segments yet" body="Build one from any combination of fields, tags, orders and dates." action={canWrite && <Button variant="primary" onClick={() => setModal({})}>New segment</Button>} />} cols={[
          { key: "n", label: "Name", render: (s) => <b>{s.name}</b> }, { key: "k", label: "Type", render: (s) => <Badge tone={s.kind === "dynamic" ? "clay" : "neutral"}>{s.kind === "dynamic" ? "Dynamic" : "Static list"}</Badge> },
          { key: "c", label: "Contacts", className: "tnum", render: (s) => num(s.cachedCount) }, { key: "u", label: "Counted", render: (s) => <Time value={s.countedAt} /> },
          { key: "a", label: "", className: "w-20 text-right", render: (s) => canWrite && <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>{s.kind === "dynamic" && <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${s.name}`} onClick={() => setModal({ edit: s })} />}{canDelete && <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${s.name}`} onClick={() => setModal({ del: s })} />}</div> }]} />}
      </Card>
      {modal && !modal.view && !modal.del && <SegmentEditor seg={modal.edit} onClose={() => setModal(null)} />}
      {modal?.view && <Members seg={modal.view} onClose={() => setModal(null)} onEdit={() => setModal({ edit: modal.view })} nav={nav} />}
      {modal?.del && <Confirm danger title="Delete this segment?" body={`"${modal.del.name}" is removed. Contacts are not deleted, but campaigns that target it can no longer be sent.`} confirm="Delete" onClose={() => setModal(null)} onConfirm={async () => { await send({ url: `/segments/${modal.del.id}`, method: "DELETE", invalidates: ["Segments"] }); toast.success("Segment deleted"); }} />}
    </>
  );
}

function SegmentEditor({ seg, onClose }) {
  const send = useSend();
  const [name, setName] = useState(seg?.name ?? ""); const [kind, setKind] = useState(seg?.kind ?? "dynamic"); const [filter, setFilter] = useState(seg?.filter ?? { op: "and", rules: [{ field: "lifecycleStage", operator: "is", value: "customer" }] });
  const [preview, setPreview] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const run = async () => { setErr(null); try { setPreview((await send({ url: "/segments/preview", body: { filter: cleanFilter(filter) } })).data); } catch (e) { setErr(e.message); setPreview(null); } };
  const save = async () => {
    setBusy(true); setErr(null);
    try { if (seg) await send({ url: `/segments/${seg.id}`, method: "PATCH", body: { name, filter: cleanFilter(filter) }, invalidates: ["Segments"] }); else await send({ url: "/segments", body: { name, kind, ...(kind === "dynamic" && { filter: cleanFilter(filter) }) }, invalidates: ["Segments"] }); toast.success("Segment saved"); onClose(); }
    catch (e) { setErr(e.details ? e.details.map((d) => d.message).join("; ") : e.message); } finally { setBusy(false); }
  };
  return (
    <Modal title={seg ? "Edit segment" : "New segment"} width="max-w-3xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button>{kind === "dynamic" && <Button icon={RefreshCw} onClick={run}>Preview</Button>}<Button variant="primary" loading={busy} disabled={!name.trim()} onClick={save}>Save segment</Button></>}>
      <div className="space-y-4">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="e.g. High value customers in Mumbai" /></Field>
        {!seg && <Field label="Type"><Segmented label="Type" value={kind} onChange={setKind} options={[{ key: "dynamic", label: "Dynamic (rules)" }, { key: "static", label: "Static list" }]} /></Field>}
        {kind === "dynamic" ? <FilterBuilder value={filter} onChange={(f) => { setFilter(f); setPreview(null); }} /> : <p className="text-[13px] text-ink-soft">A static list holds exactly the contacts you add to it, from the Contacts page (select rows, then Add to segment).</p>}
        {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
        {preview && <div className="rounded-lg border border-line bg-ink/[0.025] p-3 text-[13px]"><p><b className="tnum">{num(preview.count)}</b> contacts match right now.</p>{preview.sample?.length > 0 && <p className="mt-1 text-xs text-ink-soft">{preview.sample.map((c) => fullName(c)).join(", ")}{preview.count > preview.sample.length ? "..." : ""}</p>}</div>}
      </div>
    </Modal>
  );
}

function Members({ seg, onClose, onEdit, nav }) {
  const m = useGet(`/segments/${seg.id}/members`, { limit: 25 }, { tag: "Segments" });
  return <Modal title={seg.name} width="max-w-2xl" onClose={onClose} footer={<>{seg.kind === "dynamic" && <Button onClick={onEdit}>Edit rules</Button>}<Button variant="primary" onClick={onClose}>Close</Button></>}>
    <p className="mb-3 flex items-center gap-2 text-[13px] text-ink-soft"><Users className="size-4" />{num(seg.cachedCount)} contacts</p>
    <Table loading={m.isLoading} rows={m.data?.data} onRow={(c) => { onClose(); nav(`/contacts/${c.id}`); }} empty={<Empty title="No members yet" />} cols={[{ key: "n", label: "Name", render: (c) => <b>{fullName(c)}</b> }, { key: "e", label: "Email", render: (c) => c.email }]} />
  </Modal>;
}
