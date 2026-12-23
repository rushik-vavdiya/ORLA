import { useState } from "react";
import { Plus, Trash2, Pencil, GitMerge } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Button, Card, CardHead, Confirm, Empty, Field, IconButton, Input, Modal, Select, SkeletonRows, Tag, Badge } from "../../components/ui.jsx";
import { PromptModal } from "../Contacts.jsx";
import { useAuth } from "../../lib/auth.js";
import { humanize } from "../../lib/format.js";

export default function Fields() {
  return <div className="grid gap-5 xl:grid-cols-2"><CustomFields /><Tags /></div>;
}
function CustomFields() {
  const { isAdmin } = useAuth(); const send = useSend(); const q = useGet("/custom-fields", undefined, { tag: "Fields" }); const [m, setM] = useState(null);
  return <Card><CardHead title="Custom fields" sub="Extra facts to keep on contacts. Set them through the API or import." action={isAdmin && <Button size="sm" variant="primary" icon={Plus} onClick={() => setM({})}>Add field</Button>} />
    {q.isLoading ? <SkeletonRows /> : !q.data?.data?.length ? <Empty title="No custom fields" /> : <ul className="divide-y divide-line">{q.data.data.map((f) => <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"><div><p className="font-medium">{f.label}</p><p className="text-xs text-ink-soft">customFields.{f.key} · {humanize(f.type)}{f.options?.length ? ` · ${f.options.join(", ")}` : ""}</p></div>{isAdmin && <IconButton label={`Delete ${f.label}`} icon={Trash2} onClick={() => setM({ del: f })} />}</li>)}</ul>}
    {m && !m.del && <FieldModal onClose={() => setM(null)} />}
    {m?.del && <Confirm danger title="Delete this field definition?" body="Values already saved on contacts stay in the data, but the field stops showing in the app." confirm="Delete" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/custom-fields/${m.del.id}`, method: "DELETE", invalidates: ["Fields"] }); toast.success("Field deleted"); }} />}</Card>;
}
function FieldModal({ onClose }) {
  const send = useSend(); const [v, setV] = useState({ label: "", key: "", type: "text", options: "" }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const save = async () => { setBusy(true); setErrs({}); try { await send({ url: "/custom-fields", body: { entity: "contact", label: v.label, key: v.key || v.label.replace(/[^A-Za-z0-9_ -]/g, "").slice(0, 64), type: v.type, options: v.options.split(",").map((x) => x.trim()).filter(Boolean) }, invalidates: ["Fields"] }); toast.success("Field added"); onClose(); } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((d) => [d.path, d.message]))) : toast.error(e.message); } finally { setBusy(false); } };
  return <Modal title="New custom field" width="max-w-md" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Add field</Button></>}><div className="space-y-3"><Field label="Label" error={errs.label}><Input value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} autoFocus placeholder="Birthday month" /></Field><Field label="Key" error={errs.key} hint="Used by the API. Defaults to the label."><Input value={v.key} onChange={(e) => setV({ ...v, key: e.target.value })} /></Field><Field label="Type"><Select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{["text", "number", "date", "boolean", "select", "multiselect"].map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</Select></Field>{(v.type === "select" || v.type === "multiselect") && <Field label="Options" hint="Comma separated"><Input value={v.options} onChange={(e) => setV({ ...v, options: e.target.value })} /></Field>}</div></Modal>;
}
function Tags() {
  const { isAdmin } = useAuth(); const send = useSend(); const q = useGet("/tags", undefined, { tag: "Tags" }); const [m, setM] = useState(null);
  return <Card><CardHead title="Tags" sub="Rename a tag to merge it into another." />
    {q.isLoading ? <SkeletonRows /> : !q.data?.data?.length ? <Empty title="No tags yet" /> : <ul className="divide-y divide-line">{q.data.data.map((t) => <li key={t.tag} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px]"><span className="flex items-center gap-2"><Tag>{t.tag}</Tag><span className="tnum text-xs text-ink-soft">{t.contacts} contacts</span></span>{isAdmin && <div className="flex"><IconButton label={`Rename ${t.tag}`} icon={Pencil} className="!size-8" onClick={() => setM({ ren: t })} /><IconButton label={`Delete ${t.tag}`} icon={Trash2} className="!size-8" onClick={() => setM({ del: t })} /></div>}</li>)}</ul>}
    {m?.ren && <PromptModal title={`Rename "${m.ren.tag}"`} label="New name (an existing tag merges)" initial={m.ren.tag} onClose={() => setM(null)} onSubmit={async (to) => { try { await send({ url: "/tags/rename", body: { from: m.ren.tag, to }, invalidates: ["Tags", "Contacts", "Segments"] }); toast.success("Tag updated"); } catch (e) { toast.error(e.message); throw e; } }} />}
    {m?.del && <Confirm danger title={`Delete the tag "${m.del.tag}"?`} body={`It is removed from ${m.del.contacts} contacts. The contacts themselves stay.`} confirm="Delete tag" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/tags/${encodeURIComponent(m.del.tag)}`, method: "DELETE", invalidates: ["Tags", "Contacts", "Segments"] }); toast.success("Tag deleted"); }} />}</Card>;
}
void GitMerge; void Badge;
