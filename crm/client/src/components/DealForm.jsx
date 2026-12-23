import { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useGet, useSend } from "../api/api.js";
import { Button, Confirm, Field, Input, Select, Skeleton, Badge } from "./ui.jsx";
import { ContactPicker, OwnerSelect } from "./pickers.jsx";
import { useAuth } from "../lib/auth.js";
import { day, money } from "../lib/format.js";

export default function DealForm({ id, defaults, onDone }) {
  const send = useSend(); const nav = useNavigate(); const { canWrite, canDelete } = useAuth();
  const pipes = useGet("/deals/pipelines", undefined, { tag: "Pipelines" });
  const existing = useGet(`/deals/${id}`, undefined, { tag: "Deals", skip: !id });
  const [v, setV] = useState(null); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({}); const [confirm, setConfirm] = useState(false);
  const pls = pipes.data?.data ?? [];
  if (pipes.isLoading || (id && existing.isLoading)) return <div className="space-y-3 p-5"><Skeleton className="h-8" /><Skeleton className="h-8" /><Skeleton className="h-8" /></div>;
  const deal = existing.data?.data;
  const form = v ?? { title: deal?.title ?? "", value: deal?.value ?? "", contactId: deal?.contactId ?? defaults?.contactId ?? "", ownerId: deal?.ownerId ?? "", expectedCloseDate: (deal?.expectedCloseDate ?? "").slice(0, 10), pipelineId: deal?.pipelineId ?? defaults?.pipelineId ?? pls.find((p) => p.isDefault)?.id ?? pls[0]?.id, stageId: deal?.stageId ?? defaults?.stageId ?? "" };
  const set = (k, x) => setV({ ...form, [k]: x });
  const pipe = pls.find((p) => p.id === form.pipelineId);
  const stageId = form.stageId || pipe?.stages[0]?.id;
  const ro = !canWrite;
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const body = { title: form.title, ...(form.value !== "" && { value: Number(form.value) }), ...(form.contactId && { contactId: form.contactId }), ...(form.ownerId && { ownerId: form.ownerId }), expectedCloseDate: form.expectedCloseDate ? new Date(form.expectedCloseDate).toISOString() : null };
    try {
      if (id) { await send({ url: `/deals/${id}`, method: "PATCH", body, invalidates: ["Deals", "Reports"] }); if (stageId !== deal.stageId) await moveTo(stageId); }
      else await send({ url: "/deals", body: { ...body, pipelineId: form.pipelineId, stageId }, invalidates: ["Deals", "Reports"] });
      toast.success(id ? "Deal saved" : "Deal created"); onDone();
    } catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); }
  };
  const moveTo = (sid, lostReason) => send({ url: `/deals/${id}/move`, body: { stageId: sid, ...(lostReason && { lostReason }) }, invalidates: ["Deals", "Reports", "Timeline"] });
  const stg = pipe?.stages.find((s) => s.id === stageId);
  return (
    <form onSubmit={save} className="space-y-4 p-5">
      {deal && <div className="flex items-center gap-2 text-xs text-ink-soft"><Badge tone={deal.status === "won" ? "ok" : deal.status === "lost" ? "bad" : "neutral"}>{deal.status}</Badge><span>Entered stage {day(deal.stageEnteredAt)}</span>{deal.lostReason && <span>Lost: {deal.lostReason}</span>}</div>}
      <Field label="Title" error={errs.title}><Input value={form.title} onChange={(e) => set("title", e.target.value)} required autoFocus disabled={ro} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Value (INR)" error={errs.value}><Input type="number" min="0" value={form.value} onChange={(e) => set("value", e.target.value)} disabled={ro} /></Field>
        <Field label="Expected close"><Input type="date" value={form.expectedCloseDate} onChange={(e) => set("expectedCloseDate", e.target.value)} disabled={ro} /></Field>
      </div>
      {!id && pls.length > 1 && <Field label="Pipeline"><Select value={form.pipelineId} onChange={(e) => setV({ ...form, pipelineId: e.target.value, stageId: "" })}>{pls.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
      <Field label="Stage"><Select value={stageId} onChange={(e) => set("stageId", e.target.value)} disabled={ro}>{pipe?.stages.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.probability}%)</option>)}</Select></Field>
      <Field label="Contact"><ContactPicker value={form.contactId} onChange={(x) => set("contactId", x)} disabled={ro} /></Field>
      <Field label="Owner"><OwnerSelect value={form.ownerId} onChange={(x) => set("ownerId", x)} disabled={ro} allowNone /></Field>
      {deal && deal.value > 0 && stg && <p className="text-xs text-ink-soft">Weighted value {money((deal.value * stg.probability) / 100)}</p>}
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {!ro && <Button type="submit" variant="primary" loading={busy}>{id ? "Save changes" : "Create deal"}</Button>}
        {id && deal?.contactId && <Button onClick={() => { onDone(); nav(`/contacts/${deal.contactId}`); }}>Open contact</Button>}
        {id && canDelete && <Button variant="danger" className="ml-auto" onClick={() => setConfirm(true)}>Delete</Button>}
      </div>
      {confirm && <Confirm danger title="Delete this deal?" body="The deal and its stage history are removed. This cannot be undone." confirm="Delete deal" onClose={() => setConfirm(false)} onConfirm={async () => { await send({ url: `/deals/${id}`, method: "DELETE", invalidates: ["Deals", "Reports"] }); toast.success("Deal deleted"); onDone(); }} />}
    </form>
  );
}
