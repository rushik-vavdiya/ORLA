import { useMemo, useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Plus, Upload, Download, Search, Bookmark, X, Users, Tag as TagIcon, Trash2, UserCog, GitMerge, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend, request } from "../api/api.js";
import { Avatar, Badge, Button, Card, Confirm, Empty, ErrorState, Input, Menu, Modal, PageHeader, Select, Table, Tag, Time, useDebounced, Field } from "../components/ui.jsx";
import { Pager, usePager } from "../components/Pager.jsx";
import ContactForm, { STAGES } from "../components/ContactForm.jsx";
import ImportWizard from "../components/ImportWizard.jsx";
import Duplicates from "../components/Duplicates.jsx";
import { OwnerSelect, useTeam, teamName } from "../components/pickers.jsx";
import { openDrawer } from "../store/index.js";
import { useAuth } from "../lib/auth.js";
import { download, fullName, humanize, money } from "../lib/format.js";

const STAGE_TONE = { subscriber: "neutral", lead: "neutral", mql: "clay", sql: "clay", customer: "ok", churned: "bad" };

export default function Contacts() {
  const dispatch = useDispatch(); const send = useSend(); const { canWrite, canExport, canDelete } = useAuth();
  const [sp, setSp] = useSearchParams();
  const team = useTeam();
  const [q, setQ] = useState(""); const dq = useDebounced(q.trim(), 250);
  const [f, setF] = useState({ lifecycleStage: "", tag: "", source: "", ownerId: "" });
  const [sel, setSel] = useState(new Set());
  const [modal, setModal] = useState(sp.get("new") ? "new" : null);
  const params = useMemo(() => ({ q: dq, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) }), [dq, f]);
  const pager = usePager(JSON.stringify(params));
  const list = useGet("/contacts", { ...params, limit: 25, cursor: pager.cursor }, { tag: "Contacts" });
  const tags = useGet("/tags", undefined, { tag: "Tags" });
  const views = useGet("/views", { resource: "contacts" }, { tag: "Views" });
  useEffect(() => { if (sp.get("new")) { setModal("new"); sp.delete("new"); setSp(sp, { replace: true }); } }, [sp, setSp]);
  useEffect(() => setSel(new Set()), [list.data]);

  const hasFilter = Object.values(f).some(Boolean) || q;
  const rows = list.data?.data;
  const [busy, setBusy] = useState(false);
  const doExport = async () => { setBusy(true); try { const r = await request({ url: "/contacts/export", params }); download(r.blob, "contacts.csv"); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  const bulk = async (body, msg) => { try { const r = await send({ url: "/contacts/bulk", body: { ids: [...sel], ...body }, invalidates: ["Contacts", "Segments", "Tags", "Reports"] }); toast.success(msg ?? `Updated ${r.data?.affected ?? sel.size} contacts`); setSel(new Set()); } catch (e) { toast.error(e.message); } };

  const cols = [
    { key: "name", label: "Contact", render: (c) => <div className="flex items-center gap-3"><Avatar name={fullName(c)} size={30} /><div className="min-w-0"><p className="truncate font-medium">{fullName(c)}</p><p className="truncate text-xs text-ink-soft">{c.email}</p></div></div> },
    { key: "stage", label: "Stage", render: (c) => <Badge tone={STAGE_TONE[c.lifecycleStage]}>{humanize(c.lifecycleStage)}</Badge> },
    { key: "tags", label: "Tags", className: "max-xl:hidden", render: (c) => <div className="flex flex-wrap justify-end gap-1 md:justify-start">{c.tags?.slice(0, 3).map((t) => <Tag key={t}>{t}</Tag>)}{c.tags?.length > 3 && <span className="text-xs text-ink-soft">+{c.tags.length - 3}</span>}</div> },
    { key: "ltv", label: "Lifetime value", className: "tnum md:text-right", render: (c) => (c.orderCount ? <span>{money(c.lifetimeValue)} <span className="text-ink-soft">· {c.orderCount}</span></span> : <span className="text-ink-soft">-</span>) },
    { key: "score", label: "Score", className: "tnum", render: (c) => c.leadScore },
    { key: "owner", label: "Owner", className: "max-xl:hidden", render: (c) => teamName(team, c.ownerId) || <span className="text-ink-soft">-</span> },
    { key: "last", label: "Last activity", className: "max-lg:hidden", render: (c) => <Time value={c.lastActivityAt} /> },
  ];

  return (
    <>
      <PageHeader eyebrow="Relationships" title="Contacts" help="Everyone you sell to or talk to, in one list. Click a person to see their orders, emails, tickets and notes together on one timeline. Use Import to add many at once, tags to group people, and the filters above the list to find anyone fast." sub={rows ? `${rows.length}${list.data?.nextCursor ? "+" : ""} shown` : undefined} actions={<>
        {canExport && <Button icon={Download} loading={busy} onClick={doExport}>Export</Button>}
        {canWrite && <Button icon={Upload} onClick={() => setModal("import")}>Import</Button>}
        {canWrite && <Button icon={Copy} onClick={() => setModal("dupes")}>Find duplicates</Button>}
        {canWrite && <Button variant="primary" icon={Plus} onClick={() => setModal("new")}>New contact</Button>}
      </>} />
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-52 flex-1"><Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" /><Input aria-label="Search contacts" className="pl-8" placeholder="Search name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="w-36"><Select aria-label="Lifecycle stage" value={f.lifecycleStage} onChange={(e) => setF({ ...f, lifecycleStage: e.target.value })}><option value="">Any stage</option>{STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></div>
          <div className="w-36"><Select aria-label="Tag" value={f.tag} onChange={(e) => setF({ ...f, tag: e.target.value })}><option value="">Any tag</option>{tags.data?.data?.map((t) => <option key={t.tag} value={t.tag}>{t.tag} ({t.contacts})</option>)}</Select></div>
          <div className="w-36"><Select aria-label="Owner" value={f.ownerId} onChange={(e) => setF({ ...f, ownerId: e.target.value })}><option value="">Any owner</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></div>
          <Menu align="right" trigger={<Button icon={Bookmark}>Views{views.data?.data?.length ? ` (${views.data.data.length})` : ""}</Button>} items={[
            ...(views.data?.data ?? []).map((v) => ({ label: v.name, onClick: () => { setQ(v.query.q ?? ""); setF({ lifecycleStage: v.query.lifecycleStage ?? "", tag: v.query.tag ?? "", source: v.query.source ?? "", ownerId: v.query.ownerId ?? "" }); } })),
            ...(views.data?.data?.length ? [{ divider: true }] : []),
            { label: "Save current filters as a view", icon: Plus, onClick: () => setModal("saveview") },
            ...((views.data?.data ?? []).map((v) => ({ label: `Delete "${v.name}"`, icon: Trash2, danger: true, onClick: () => send({ url: `/views/${v.id}`, method: "DELETE", invalidates: ["Views"] }).then(() => toast.success("View deleted")).catch((e) => toast.error(e.message)) }))),
          ]} />
          {hasFilter && <Button variant="quiet" icon={X} onClick={() => { setQ(""); setF({ lifecycleStage: "", tag: "", source: "", ownerId: "" }); }}>Clear</Button>}
        </div>
        {sel.size > 0 && (
          <div role="region" aria-label="Bulk actions" className="flex flex-wrap items-center gap-2 border-b border-line bg-clay/8 px-3 py-2 text-[13px]"><b className="tnum">{sel.size} selected</b>
            {canWrite && <><Button size="sm" icon={TagIcon} onClick={() => setModal("tag")}>Add tag</Button><Button size="sm" icon={UserCog} onClick={() => setModal("owner")}>Set owner</Button><Menu align="left" trigger={<Button size="sm">Set stage</Button>} items={STAGES.map((s) => ({ label: humanize(s), onClick: () => bulk({ action: "set_lifecycle", lifecycleStage: s }) }))} /><Button size="sm" icon={Users} onClick={() => setModal("segment")}>Add to segment</Button></>}
            {sel.size === 2 && canWrite && <Button size="sm" icon={GitMerge} onClick={() => setModal("merge")}>Merge</Button>}
            {canDelete && <Button size="sm" variant="danger" icon={Trash2} onClick={() => setModal("delete")}>Delete</Button>}
            <Button size="sm" variant="quiet" className="ml-auto" onClick={() => setSel(new Set())}>Deselect</Button>
          </div>)}
        {list.error ? <ErrorState error={list.error} retry={list.refetch} /> : (
          <Table cols={cols} rows={rows} loading={list.isLoading} selectable={canWrite} selected={sel} onSelect={setSel} onRow={(c) => dispatch(openDrawer({ kind: "contact", id: c.id }))}
            empty={hasFilter ? <Empty icon={Search} title="No contacts match" body="Try removing a filter or searching for something else." action={<Button onClick={() => { setQ(""); setF({ lifecycleStage: "", tag: "", source: "", ownerId: "" }); }}>Clear filters</Button>} /> : <Empty icon={Users} title="No contacts yet" body="Add one, import a CSV, or connect your store so customers arrive on their own." action={canWrite && <Button variant="primary" icon={Plus} onClick={() => setModal("new")}>New contact</Button>} />} />
        )}
        <Pager pager={pager} nextCursor={list.data?.nextCursor} loading={list.isFetching} />
      </Card>

      {modal === "new" && <ContactForm onClose={() => setModal(null)} />}
      {modal === "import" && <ImportWizard onClose={() => setModal(null)} />}
      {modal === "dupes" && <Duplicates onClose={() => setModal(null)} />}
      {modal === "saveview" && <SaveView params={params} onClose={() => setModal(null)} />}
      {modal === "tag" && <PromptModal title="Add a tag" label="Tag" onClose={() => setModal(null)} onSubmit={(tag) => bulk({ action: "add_tag", tag }, `Tagged ${sel.size} contacts`)} />}
      {modal === "owner" && <OwnerModal onClose={() => setModal(null)} onSubmit={(ownerId) => bulk({ action: "set_owner", ownerId: ownerId || null })} />}
      {modal === "segment" && <SegmentModal onClose={() => setModal(null)} onSubmit={(segmentId) => bulk({ action: "add_to_segment", segmentId }, "Added to segment")} />}
      {modal === "delete" && <Confirm danger title={`Delete ${sel.size} contacts?`} body="They disappear from lists, segments and reports. Their orders and history are kept anonymised. This cannot be undone." confirm="Delete" onClose={() => setModal(null)} onConfirm={() => bulk({ action: "delete" }, "Contacts deleted")} />}
      {modal === "merge" && <MergeModal ids={[...sel]} onClose={() => setModal(null)} onDone={() => setSel(new Set())} />}
    </>
  );
}

export function PromptModal({ title, label, onClose, onSubmit, initial = "", cta = "Save" }) {
  const [v, setV] = useState(initial); const [busy, setBusy] = useState(false);
  const go = async (e) => { e?.preventDefault(); if (!v.trim()) return; setBusy(true); try { await onSubmit(v.trim()); onClose(); } finally { setBusy(false); } };
  return <Modal title={title} width="max-w-sm" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={go}>{cta}</Button></>}><form onSubmit={go}><Field label={label}><Input value={v} onChange={(e) => setV(e.target.value)} autoFocus /></Field></form></Modal>;
}
function OwnerModal({ onClose, onSubmit }) {
  const [v, setV] = useState(""); const [busy, setBusy] = useState(false);
  return <Modal title="Set owner" width="max-w-sm" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={async () => { setBusy(true); await onSubmit(v); onClose(); }}>Apply</Button></>}><Field label="Owner"><OwnerSelect value={v} onChange={setV} allowNone noneLabel="No owner" /></Field></Modal>;
}
function SegmentModal({ onClose, onSubmit }) {
  const segs = useGet("/segments", undefined, { tag: "Segments" }); const [v, setV] = useState("");
  const staticSegs = (segs.data?.data ?? []).filter((s) => s.kind === "static");
  return <Modal title="Add to segment" width="max-w-sm" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!v} onClick={async () => { await onSubmit(v); onClose(); }}>Add</Button></>}>{staticSegs.length ? <Field label="Static segment"><Select value={v} onChange={(e) => setV(e.target.value)}><option value="">Choose...</option>{staticSegs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field> : <p className="text-[13px] text-ink-soft">You have no static segments yet. Create one on the Segments page, then come back.</p>}</Modal>;
}
function SaveView({ params, onClose }) {
  const send = useSend();
  return <PromptModal title="Save view" label="Name this view" cta="Save view" onClose={onClose} onSubmit={async (name) => { try { await send({ url: "/views", body: { name, resource: "contacts", query: Object.fromEntries(Object.entries(params).filter(([, v]) => v)) }, invalidates: ["Views"] }); toast.success("View saved"); } catch (e) { toast.error(e.message); throw e; } }} />;
}
function MergeModal({ ids, onClose, onDone }) {
  const send = useSend(); const a = useGet(`/contacts/${ids[0]}`, undefined, { tag: "Contact" }); const b = useGet(`/contacts/${ids[1]}`, undefined, { tag: "Contact" });
  const [primary, setPrimary] = useState(0); const ca = a.data?.data, cb = b.data?.data;
  return <Modal title="Merge two contacts" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ca || !cb} onClick={async () => { try { await send({ url: "/contacts/merge", body: { primaryId: ids[primary], duplicateId: ids[1 - primary] }, invalidates: ["Contacts", "Contact", "Timeline", "Segments"] }); toast.success("Contacts merged"); onDone(); onClose(); } catch (e) { toast.error(e.message); } }}>Merge contacts</Button></>}>
    <p className="mb-3 text-[13px] text-ink-soft">Pick the record to keep. Orders, tags, deals, tickets and history from the other one move across, then it is removed.</p>
    <div className="grid grid-cols-2 gap-3">{[ca, cb].map((c, i) => <label key={i} className={`cursor-pointer rounded-lg border p-3 text-[13px] ${primary === i ? "border-clay bg-clay/6" : "border-line"}`}><input type="radio" name="primary" className="mr-2 accent-[var(--clay)]" checked={primary === i} onChange={() => setPrimary(i)} />Keep this one{c && <><p className="mt-2 font-medium">{fullName(c)}</p><p className="text-ink-soft">{c.email}</p><p className="mt-1 tnum text-ink-soft">{c.orderCount} orders · {money(c.lifetimeValue)}</p></>}</label>)}</div>
  </Modal>;
}
