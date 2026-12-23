import { useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Confirm, Empty, Field, IconButton, Input, Modal, Select, SkeletonRows, Check_ } from "../../components/ui.jsx";
import { useAuth } from "../../lib/auth.js";

export default function Pipelines() {
  const { isAdmin } = useAuth(); const send = useSend(); const q = useGet("/deals/pipelines", undefined, { tag: "Pipelines" }); const [m, setM] = useState(null);
  return (
    <Card><CardHead title="Sales pipelines" sub="The stages a deal moves through." action={isAdmin && <Button size="sm" variant="primary" icon={Plus} onClick={() => setM({})}>New pipeline</Button>} />
      {q.isLoading ? <SkeletonRows /> : !q.data?.data?.length ? <Empty title="No pipelines" /> : <ul className="divide-y divide-line">{q.data.data.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"><div><p className="flex items-center gap-2 font-medium">{p.name}{p.isDefault && <Badge tone="clay">Default</Badge>}</p><p className="mt-0.5 text-xs text-ink-soft">{p.stages.map((s) => s.name).join(" → ")} · marked rotting after {p.rotDays} days</p></div>{isAdmin && <div className="flex gap-1"><Button size="sm" onClick={() => setM({ edit: p })}>Edit</Button>{!p.isDefault && <IconButton label={`Delete ${p.name}`} icon={Trash2} onClick={() => setM({ del: p })} />}</div>}</li>)}</ul>}
      {m && !m.del && <Editor p={m.edit} onClose={() => setM(null)} />}
      {m?.del && <Confirm danger title="Delete this pipeline?" body={`"${m.del.name}" can only be deleted when it has no deals.`} confirm="Delete" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/deals/pipelines/${m.del.id}`, method: "DELETE", invalidates: ["Pipelines", "Deals"] }); toast.success("Pipeline deleted"); }} />}
    </Card>
  );
}
function Editor({ p, onClose }) {
  const send = useSend();
  const [v, setV] = useState({ name: p?.name ?? "", rotDays: p?.rotDays ?? 14, isDefault: p?.isDefault ?? false, lostReasons: (p?.lostReasons ?? ["Price", "No response"]).join("\n"), stages: p?.stages ?? [{ name: "New", probability: 10, kind: "open" }, { name: "Won", probability: 100, kind: "won" }, { name: "Lost", probability: 0, kind: "lost" }] });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const st = (i, k, x) => setV({ ...v, stages: v.stages.map((s, j) => (j === i ? { ...s, [k]: x } : s)) });
  const mv = (i, d) => { const s = [...v.stages]; [s[i], s[i + d]] = [s[i + d], s[i]]; setV({ ...v, stages: s }); };
  const save = async () => { setBusy(true); setErr(null); try { const body = { name: v.name, rotDays: Number(v.rotDays), isDefault: v.isDefault, lostReasons: v.lostReasons.split("\n").map((x) => x.trim()).filter(Boolean), stages: v.stages.map((s) => ({ ...(s.id && { id: s.id }), name: s.name, probability: Number(s.probability), kind: s.kind })) }; if (p) await send({ url: `/deals/pipelines/${p.id}`, method: "PATCH", body, invalidates: ["Pipelines", "Deals"] }); else await send({ url: "/deals/pipelines", body, invalidates: ["Pipelines"] }); toast.success("Pipeline saved"); onClose(); } catch (e) { setErr(e.details ? e.details.map((d) => `${d.path}: ${d.message}`).join(" · ") : e.message); } finally { setBusy(false); } };
  return <Modal title={p ? "Edit pipeline" : "New pipeline"} width="max-w-2xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save pipeline</Button></>}><div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2"><Field label="Name"><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field><Field label="Mark a deal rotting after (days)"><Input type="number" min="1" value={v.rotDays} onChange={(e) => setV({ ...v, rotDays: e.target.value })} /></Field></div>
    <div><p className="mb-2 text-xs font-medium">Stages, in order</p><ul className="space-y-2">{v.stages.map((s, i) => <li key={s.id ?? i} className="grid grid-cols-[1fr_84px_110px_auto] items-center gap-2"><Input aria-label="Stage name" value={s.name} onChange={(e) => st(i, "name", e.target.value)} /><Input aria-label="Win probability" type="number" min="0" max="100" value={s.probability} onChange={(e) => st(i, "probability", e.target.value)} /><Select aria-label="Stage type" value={s.kind} onChange={(e) => st(i, "kind", e.target.value)}><option value="open">Open</option><option value="won">Won</option><option value="lost">Lost</option></Select><div className="flex"><IconButton label="Move up" icon={ArrowUp} disabled={!i} onClick={() => mv(i, -1)} className="!size-8" /><IconButton label="Move down" icon={ArrowDown} disabled={i === v.stages.length - 1} onClick={() => mv(i, 1)} className="!size-8" /><IconButton label="Remove stage" icon={Trash2} disabled={v.stages.length <= 2} onClick={() => setV({ ...v, stages: v.stages.filter((_, j) => j !== i) })} className="!size-8" /></div></li>)}</ul><Button className="mt-2" size="sm" icon={Plus} onClick={() => setV({ ...v, stages: [...v.stages, { name: "", probability: 50, kind: "open" }] })}>Add stage</Button><p className="mt-1.5 text-xs text-ink-soft">Probability (%) drives the weighted forecast. Keep at least one Won and one Lost stage.</p></div>
    <Field label="Reasons a deal can be lost" hint="One per line."><textarea rows={4} className="w-full rounded-md border border-line bg-white px-3 py-2 text-[13px]" value={v.lostReasons} onChange={(e) => setV({ ...v, lostReasons: e.target.value })} /></Field>
    <Check_ checked={v.isDefault} onChange={(x) => setV({ ...v, isDefault: x })} label="Make this the default pipeline" />{err && <p role="alert" className="text-[13px] text-bad">{err}</p>}</div></Modal>;
}
