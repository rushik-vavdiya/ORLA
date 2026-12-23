import { useState } from "react";
import { Link } from "react-router-dom";
import QuickAutomation from "../components/QuickAutomation.jsx";
import RecipeGallery from "../components/RecipeGallery.jsx";
import { Plus, Mail, Play, Trash2, ArrowDown, Clock, Zap, GitBranch, ChevronUp, ChevronDown, Workflow, History, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Card, CardHead, Confirm, Empty, ErrorState, Field, IconButton, Input, Menu, Modal, PageHeader, Select, SkeletonRows, Table, Textarea, Time, Check_ } from "../components/ui.jsx";
import FilterBuilder, { cleanFilter, emptyFilter } from "../components/FilterBuilder.jsx";
import { ContactPicker, OwnerSelect } from "../components/pickers.jsx";
import { STAGES } from "../components/ContactForm.jsx";
import { useAuth } from "../lib/auth.js";
import { cx, humanize, num } from "../lib/format.js";

const TRIGGER_LABEL = { contact_created: "A contact is created", tag_added: "A tag is added", order_placed: "An order is placed", order_status: "An order status changes", ticket_created: "A support ticket is created", cart_abandoned: "A cart is abandoned", deal_stage_changed: "A deal changes stage", inbound_event: "An event arrives from your site", no_activity: "A contact goes quiet" };
const ACTION_LABEL = { send_email: "Send an email", create_task: "Create a task", change_stage: "Change lifecycle stage", add_tag: "Add a tag", remove_tag: "Remove a tag", update_field: "Update a field", assign_owner: "Assign an owner", call_webhook: "Call a webhook", notify: "Notify a teammate" };
const RUN_TONE = { running: "clay", waiting: "warn", completed: "ok", stopped: "neutral", failed: "bad" };
const DEFAULT_STEP = { send_email: { marketing: true }, create_task: { title: "", dueInDays: 1, assignee: "owner" }, change_stage: { stage: "customer" }, add_tag: { tag: "" }, remove_tag: { tag: "" }, update_field: { field: "city", value: "" }, assign_owner: { owner: "round_robin" }, call_webhook: { url: "" }, notify: { message: "", to: "owner" } };

export default function Automations() {
  const { canWrite, canDelete } = useAuth(); const send = useSend();
  const q = useGet("/automations", undefined, { tag: "Automations" });
  const presets = useGet("/automations/presets", undefined, { tag: "Automations" });
  const [m, setM] = useState(null);
  const mail = useGet("/emails/settings", undefined, { tag: "Settings" });
  const toggle = (a) => send({ url: `/automations/${a.id}`, method: "PATCH", body: { active: !a.active }, invalidates: ["Automations"], optimistic: { url: "/automations", recipe: (d) => { const x = d.data.find((y) => y.id === a.id); if (x) x.active = !a.active; } } }).then(() => toast.success(a.active ? "Paused" : "Automation is live")).catch((e) => toast.error(e.message));
  return (
    <>
      <PageHeader eyebrow="Email" title="Automatic emails" help="Things the CRM does by itself. Choose a trigger such as a new contact or an abandoned cart, then add steps like wait one hour, send an email or add a tag. Start from a ready-made recipe. New automations start switched off." sub="When something happens, do the follow-up for you. Every run is logged." actions={canWrite && <>
        <Button icon={Sparkles} onClick={() => setM({ recipes: true })}>Ready-made</Button>
        <Button variant="primary" icon={Mail} onClick={() => setM({ quick: true })}>Quick email</Button>
        <Button icon={Plus} onClick={() => setM({ edit: null })}>New automation</Button></>} />
      {mail.data && mail.data.data.mode !== "smtp" && <p role="status" className="mb-4 flex flex-wrap items-center gap-x-2 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-[13px] text-warn"><b>Emails are not being delivered yet.</b> Automations will run and record each email, but nothing reaches the customer until you connect your email account. <Link to="/settings/email" className="font-medium underline underline-offset-2">Connect email (2 minutes)</Link></p>}
      <Card>{q.error ? <ErrorState error={q.error} retry={q.refetch} /> : <Table loading={q.isLoading} rows={q.data?.data} onRow={(a) => setM({ runs: a })} empty={<Empty icon={Workflow} title="No automations yet" body="Start from a preset like abandoned-cart recovery, or build your own." />} cols={[
        { key: "n", label: "Automation", render: (a) => <div><b>{a.name}</b><p className="text-xs text-ink-soft">{TRIGGER_LABEL[a.trigger.type]} · {a.steps.length} step{a.steps.length > 1 ? "s" : ""}</p></div> },
        { key: "s", label: "Status", render: (a) => <div onClick={(e) => e.stopPropagation()}><label className="inline-flex cursor-pointer items-center gap-2 text-[13px]"><input type="checkbox" role="switch" className="accent-[var(--clay)]" disabled={!canWrite} checked={a.active} onChange={() => toggle(a)} aria-label={`${a.name} is ${a.active ? "on" : "off"}`} />{a.active ? <Badge tone="ok">On</Badge> : <Badge>Off</Badge>}</label></div> },
        { key: "r", label: "Runs", className: "tnum", render: (a) => Object.values(a.runs ?? {}).reduce((x, y) => x + y, 0) || "-" },
        { key: "a", label: "", render: (a) => canWrite && <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><Button size="sm" onClick={() => setM({ edit: a })}>Edit</Button>{canDelete && <IconButton label={`Delete ${a.name}`} icon={Trash2} onClick={() => setM({ del: a })} />}</div> }]} />}</Card>
      {m && "edit" in m && <Builder a={m.edit} onClose={() => setM(null)} />}
      {m?.quick && <QuickAutomation onClose={() => setM(null)} />}
      {m?.recipes && <RecipeGallery onClose={() => setM(null)} />}
      {m?.runs && <Runs a={m.runs} onClose={() => setM(null)} canWrite={canWrite} />}
      {m?.del && <Confirm danger title="Delete this automation?" body={`"${m.del.name}" and its run history are removed. Runs in progress stop.`} confirm="Delete" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/automations/${m.del.id}`, method: "DELETE", invalidates: ["Automations"] }); toast.success("Deleted"); }} />}
    </>
  );
}

function Builder({ a, onClose }) {
  const send = useSend(); const tpl = useGet("/emails/templates", undefined, { tag: "Templates" });
  const [v, setV] = useState(() => ({ name: a?.name ?? "", description: a?.description ?? "", active: a?.active ?? false, trigger: a?.trigger ?? { type: "contact_created", config: {} }, conditions: a?.conditions ?? null, reentryDays: a?.reentryDays ?? 0, steps: a?.steps ?? [] }));
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const setStep = (i, s) => setV({ ...v, steps: v.steps.map((x, j) => (j === i ? s : x)) });
  const nextId = () => { let n = v.steps.length + 1; while (v.steps.some((s) => s.id === `s${n}`)) n++; return `s${n}`; };
  const add = (kind, type) => setV({ ...v, steps: [...v.steps, kind === "delay" ? { id: nextId(), kind, type: "delay", minutes: 60 } : kind === "condition" ? { id: nextId(), kind, type: "condition", rules: { op: "and", rules: [{ field: "tags", operator: "has", value: "" }] } } : { id: nextId(), kind: "action", type, ...DEFAULT_STEP[type] }] });
  const move = (i, d) => { const s = [...v.steps]; [s[i], s[i + d]] = [s[i + d], s[i]]; setV({ ...v, steps: s }); };
  const setTrig = (type) => setV({ ...v, trigger: { type, config: type === "order_status" ? { status: "shipped" } : type === "inbound_event" ? { eventType: "" } : type === "no_activity" ? { days: 30 } : {} } });
  const body = () => ({ name: v.name, description: v.description || undefined, active: v.active, trigger: v.trigger, ...(v.conditions && cleanFilter(v.conditions).rules.length ? { conditions: cleanFilter(v.conditions) } : {}), reentryDays: Number(v.reentryDays) || 0, steps: v.steps.map((s) => (s.kind === "condition" ? { ...s, rules: cleanFilter(s.rules) } : s)) });
  const save = async () => {
    setBusy(true); setErr(null);
    try { const b = body(); if (a) await send({ url: `/automations/${a.id}`, method: "PATCH", body: { ...b, conditions: b.conditions ?? null }, invalidates: ["Automations"] }); else await send({ url: "/automations", body: b, invalidates: ["Automations"] }); toast.success("Automation saved"); onClose(); }
    catch (e) { setErr(e.details ? e.details.map((d) => `${d.path || "form"}: ${d.message}`).join(" · ") : e.message); } finally { setBusy(false); }
  };
  const tc = (k, x) => setV({ ...v, trigger: { ...v.trigger, config: { ...v.trigger.config, [k]: x } } });
  return (
    <Modal title={a ? "Edit automation" : "New automation"} width="max-w-3xl" onClose={onClose} footer={<><Check_ checked={v.active} onChange={(x) => setV({ ...v, active: x })} label="Turn on when saved" /><span className="flex-1" /><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!v.name.trim() || !v.steps.length} onClick={save}>Save automation</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Name"><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field><Field label="Description (optional)"><Input value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field></div>
        <section className="rounded-xl border border-clay/40 bg-clay/5 p-4"><p className="eyebrow mb-2 flex items-center gap-1.5 !text-clay"><Zap className="size-3.5" />When</p>
          <div className="grid gap-3 sm:grid-cols-2"><Select aria-label="Trigger" value={v.trigger.type} onChange={(e) => setTrig(e.target.value)}>{Object.entries(TRIGGER_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            {v.trigger.type === "tag_added" && <Input aria-label="Tag (blank = any)" placeholder="Tag name (blank for any tag)" value={v.trigger.config.tag ?? ""} onChange={(e) => tc("tag", e.target.value || undefined)} />}
            {v.trigger.type === "order_placed" && <Input aria-label="Minimum order total" type="number" placeholder="Minimum total (optional)" value={v.trigger.config.minTotal ?? ""} onChange={(e) => tc("minTotal", e.target.value === "" ? undefined : Number(e.target.value))} />}
            {v.trigger.type === "order_status" && <Select aria-label="Order status" value={v.trigger.config.status ?? ""} onChange={(e) => tc("status", e.target.value || undefined)}><option value="">Any change</option>{["paid", "shipped", "delivered", "cancelled", "refunded"].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select>}
            {v.trigger.type === "inbound_event" && <Input aria-label="Event type" placeholder="Event type, e.g. wishlist_added" value={v.trigger.config.eventType ?? ""} onChange={(e) => tc("eventType", e.target.value)} />}
            {v.trigger.type === "no_activity" && <Input aria-label="Days" type="number" min="1" placeholder="Days with no activity" value={v.trigger.config.days ?? ""} onChange={(e) => tc("days", Number(e.target.value))} />}
            {v.trigger.type === "deal_stage_changed" && <div className="grid grid-cols-2 gap-2"><Input aria-label="From stage" placeholder="From (any)" value={v.trigger.config.fromStage ?? ""} onChange={(e) => tc("fromStage", e.target.value || undefined)} /><Input aria-label="To stage" placeholder="To (any)" value={v.trigger.config.toStage ?? ""} onChange={(e) => tc("toStage", e.target.value || undefined)} /></div>}</div>
          <details className="mt-3 text-[13px]" open={!!v.conditions}><summary className="cursor-pointer text-ink-soft">Only for contacts matching... (optional)</summary><div className="mt-2"><FilterBuilder value={v.conditions ?? emptyFilter()} onChange={(f) => setV({ ...v, conditions: f })} /></div></details>
          <div className="mt-3 flex items-center gap-2 text-[13px]"><span>Let the same contact enter again after</span><Input aria-label="Days before re-entry" type="number" min="0" className="w-20" value={v.reentryDays} onChange={(e) => setV({ ...v, reentryDays: e.target.value })} /><span>days (0 = only once)</span></div>
        </section>
        {v.steps.map((s, i) => (
          <div key={s.id}><div className="flex justify-center py-1 text-ink-soft"><ArrowDown className="size-4" /></div>
            <section className="rounded-xl border border-line bg-white p-4"><header className="mb-3 flex items-center justify-between"><p className="eyebrow flex items-center gap-1.5">{s.kind === "delay" ? <Clock className="size-3.5" /> : s.kind === "condition" ? <GitBranch className="size-3.5" /> : <Zap className="size-3.5" />}Step {i + 1} · {s.kind === "delay" ? "Wait" : s.kind === "condition" ? "Only continue if" : ACTION_LABEL[s.type]}</p>
              <div className="flex"><IconButton label="Move up" icon={ChevronUp} disabled={!i} onClick={() => move(i, -1)} className="!size-7" /><IconButton label="Move down" icon={ChevronDown} disabled={i === v.steps.length - 1} onClick={() => move(i, 1)} className="!size-7" /><IconButton label="Remove step" icon={Trash2} onClick={() => setV({ ...v, steps: v.steps.filter((_, j) => j !== i) })} className="!size-7" /></div></header>
              <StepFields s={s} set={(x) => setStep(i, x)} templates={tpl.data?.data ?? []} /></section></div>))}
        <div className="flex justify-center pt-1"><Menu align="left" trigger={<Button icon={Plus}>Add step</Button>} items={[{ label: "Wait for a while", icon: Clock, onClick: () => add("delay") }, { label: "Only continue if...", icon: GitBranch, onClick: () => add("condition") }, { divider: true }, ...Object.entries(ACTION_LABEL).map(([t, l]) => ({ label: l, onClick: () => add("action", t) }))]} /></div>
        {err && <p role="alert" className="rounded-md bg-bad/10 px-3 py-2 text-[13px] text-bad">{err}</p>}
        <p className="text-xs text-ink-soft">Steps run in order. A contact that fails a condition stops there. Emails marked as marketing skip people who have not agreed to marketing.</p>
      </div>
    </Modal>
  );
}

function StepFields({ s, set, templates }) {
  const u = (k, x) => set({ ...s, [k]: x });
  if (s.kind === "delay") { const unit = s.minutes % 1440 === 0 ? 1440 : s.minutes % 60 === 0 ? 60 : 1; return <div className="flex items-center gap-2 text-[13px]">Wait<Input aria-label="Amount" className="w-24" type="number" min="1" value={s.minutes / unit} onChange={(e) => u("minutes", Math.max(1, Number(e.target.value) || 1) * unit)} /><div className="w-32"><Select aria-label="Unit" value={unit} onChange={(e) => u("minutes", (s.minutes / unit) * Number(e.target.value))}><option value="1">minutes</option><option value="60">hours</option><option value="1440">days</option></Select></div></div>; }
  if (s.kind === "condition") return <FilterBuilder value={s.rules} onChange={(r) => u("rules", r)} />;
  switch (s.type) {
    case "send_email": return <div className="space-y-3"><Field label="Template"><Select value={s.templateId ?? ""} onChange={(e) => set(e.target.value ? { ...s, templateId: e.target.value, subject: undefined, bodyHtml: undefined } : { ...s, templateId: undefined })}><option value="">Write it here instead</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
      {!s.templateId && <><Field label="Subject"><Input value={s.subject ?? ""} onChange={(e) => u("subject", e.target.value)} /></Field><Field label="Message (HTML)" hint="{{firstName|there}} personalises."><Textarea rows={5} value={s.bodyHtml ?? ""} onChange={(e) => u("bodyHtml", e.target.value)} /></Field></>}
      <Check_ checked={s.marketing} onChange={(x) => u("marketing", x)} label="This is marketing (skip anyone without consent or who unsubscribed)" /></div>;
    case "create_task": return <div className="grid gap-3 sm:grid-cols-3"><Field label="Task title" className="sm:col-span-3"><Input value={s.title} onChange={(e) => u("title", e.target.value)} /></Field><Field label="Due in (days)"><Input type="number" min="0" value={s.dueInDays} onChange={(e) => u("dueInDays", Number(e.target.value))} /></Field><Field label="Assign to" className="sm:col-span-2"><Select value={s.assignee} onChange={(e) => u("assignee", e.target.value)}><option value="owner">The contact's owner</option><option value="none">Nobody</option></Select></Field></div>;
    case "change_stage": return <Field label="Set lifecycle stage to"><Select value={s.stage} onChange={(e) => u("stage", e.target.value)}>{STAGES.map((x) => <option key={x} value={x}>{humanize(x)}</option>)}</Select></Field>;
    case "add_tag": case "remove_tag": return <Field label="Tag"><Input value={s.tag} onChange={(e) => u("tag", e.target.value)} /></Field>;
    case "update_field": return <div className="grid gap-3 sm:grid-cols-2"><Field label="Field"><Input value={s.field} onChange={(e) => u("field", e.target.value)} placeholder="city, source, customFields.Tier" /></Field><Field label="New value"><Input value={s.value} onChange={(e) => u("value", e.target.value)} /></Field></div>;
    case "assign_owner": return <Field label="Assign to"><Select value={s.owner} onChange={(e) => u("owner", e.target.value)}><option value="round_robin">Teammates in turn (round robin)</option></Select></Field>;
    case "call_webhook": return <Field label="URL" hint="Receives a JSON POST with the contact and run details."><Input type="url" value={s.url} onChange={(e) => u("url", e.target.value)} placeholder="https://" /></Field>;
    case "notify": return <div className="grid gap-3 sm:grid-cols-3"><Field label="Message" className="sm:col-span-2"><Input value={s.message} onChange={(e) => u("message", e.target.value)} /></Field><Field label="To"><Select value={s.to} onChange={(e) => u("to", e.target.value)}><option value="owner">The contact's owner</option></Select></Field></div>;
    default: return null;
  }
}

function Runs({ a, onClose, canWrite }) {
  const send = useSend();
  const q = useGet(`/automations/${a.id}/runs`, { limit: 30 }, { tag: "Runs", poll: 8000 });
  const [open, setOpen] = useState(null);
  const run = useGet(`/automations/runs/${open}`, undefined, { tag: "Runs", skip: !open });
  const [manual, setManual] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <Modal title={a.name} width="max-w-3xl" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Close</Button>}>
      <div className="mb-4 flex flex-wrap items-end gap-2">{canWrite && <><div className="min-w-60 flex-1"><Field label="Run it now for one contact"><ContactPicker value={manual} onChange={setManual} /></Field></div><Button icon={Play} loading={busy} disabled={!manual} onClick={async () => { setBusy(true); try { await send({ url: `/automations/${a.id}/run`, body: { contactId: manual }, invalidates: ["Runs", "Automations"] }); toast.success("Started"); setManual(""); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }}>Run</Button></>}</div>
      <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-semibold"><History className="size-4" />Run log</h3>
      {q.isLoading ? <SkeletonRows rows={4} /> : !q.data?.data?.length ? <Empty title="No runs yet" body={a.active ? "It will start the next time the trigger happens." : "This automation is off. Turn it on to start."} /> : (
        <ul className="divide-y divide-line rounded-lg border border-line">{q.data.data.map((r) => (
          <li key={r.id}><button className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[13px] hover:bg-ink/4" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}><span className="flex items-center gap-2"><Badge tone={RUN_TONE[r.status]}>{humanize(r.status)}</Badge><span className="text-ink-soft">{r.reason ?? `step ${r.cursor} of ${a.steps.length}`}</span></span><Time value={r.startedAt} /></button>
            {open === r.id && <div className="border-t border-line bg-ink/[0.025] px-3 py-2 text-xs">{!run.data ? <div className="skeleton h-10" /> : <ol className="space-y-1">{run.data.data.log.map((l, i) => <li key={i} className="flex gap-2"><Badge tone={l.status === "ok" ? "ok" : l.status === "error" ? "bad" : "neutral"}>{l.status}</Badge><span>Step {l.index + 1}: {humanize(l.type)}{l.note ? ` - ${l.note}` : ""}</span></li>)}{run.data.data.log.length === 0 && <li className="text-ink-soft">Nothing has run yet.</li>}{canWrite && ["running", "waiting"].includes(r.status) && <li><Button size="sm" variant="danger" onClick={() => send({ url: `/automations/runs/${r.id}/cancel`, body: {}, invalidates: ["Runs"] }).then(() => toast.success("Run cancelled"))}>Cancel this run</Button></li>}</ol>}</div>}</li>))}</ul>)}
    </Modal>
  );
}
void Card; void CardHead; void num; void cx; void OwnerSelect;
