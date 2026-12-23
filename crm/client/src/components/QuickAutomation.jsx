import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSend } from "../api/api.js";
import { Button, Check_, Field, Input, Modal, Select, Textarea } from "./ui.jsx";

/** The simplest way to automate an email: when this happens, wait a bit, send this. */
export const WHEN = [
  { key: "signup", label: "Someone signs up (new contact)", trigger: { type: "contact_created", config: {} }, transactional: false, reentry: 0 },
  { key: "order", label: "An order is placed", trigger: { type: "order_placed", config: {} }, transactional: true, vars: ["trigger.externalId", "trigger.total", "trigger.currency"], reentry: 0 },
  { key: "shipped", label: "An order is shipped", trigger: { type: "order_status", config: { status: "shipped" } }, transactional: true, vars: ["trigger.externalId"], reentry: 0 },
  { key: "delivered", label: "An order is delivered", trigger: { type: "order_status", config: { status: "delivered" } }, transactional: true, vars: ["trigger.externalId"], reentry: 0 },
  { key: "cart", label: "A cart is abandoned", trigger: { type: "cart_abandoned", config: {} }, transactional: false, reentry: 3 },
  { key: "ticket", label: "A support ticket is created", trigger: { type: "ticket_created", config: {} }, transactional: true, vars: ["trigger.number"], reentry: 0 },
  { key: "tag", label: "A tag is added to someone", trigger: { type: "tag_added", config: { tag: "" } }, transactional: false, reentry: 0 },
  { key: "quiet", label: "Someone has gone quiet", trigger: { type: "no_activity", config: { days: 30 } }, transactional: false, reentry: 90 },
];
const WAIT = [[0, "Right away"], [60, "1 hour"], [360, "6 hours"], [1440, "1 day"], [4320, "3 days"], [10080, "1 week"], [20160, "2 weeks"]];
const BASE_VARS = ["firstName|there", "fullName", "city"];
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const toHtml = (text) => text.trim().split(/\n{2,}/).map((p) => `<p style="font:16px/1.5 system-ui,sans-serif">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");

export default function QuickAutomation({ onClose }) {
  const send = useSend(); const msg = useRef(null);
  const [when, setWhen] = useState("order"); const [tag, setTag] = useState(""); const [days, setDays] = useState(30);
  const [wait, setWait] = useState(0); const [subject, setSubject] = useState(""); const [text, setText] = useState("");
  const [marketing, setMarketing] = useState(null); const [on, setOn] = useState(true); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const w = WHEN.find((x) => x.key === when);
  const isMarketing = marketing ?? !w.transactional;
  const caret = useRef(null);
  // After the new text is on screen, put the cursor right after the inserted detail.
  useEffect(() => { if (caret.current != null && msg.current) { msg.current.focus(); msg.current.setSelectionRange(caret.current, caret.current); caret.current = null; } }, [text]);
  const insert = (name) => { const t = `{{${name}}}`; const at = msg.current?.selectionStart ?? text.length; caret.current = at + t.length; setText(text.slice(0, at) + t + text.slice(at)); };

  const save = async (e) => {
    e.preventDefault(); setErr("");
    if (when === "tag" && !tag.trim()) return setErr("Type the tag name that should start this email.");
    setBusy(true);
    const trigger = { type: w.trigger.type, config: when === "tag" ? { tag: tag.trim() } : when === "quiet" ? { days: Number(days) || 30 } : w.trigger.config };
    const steps = [...(wait ? [{ id: "wait", kind: "delay", type: "delay", minutes: wait }] : []), { id: "email", kind: "action", type: "send_email", subject: subject.trim(), bodyHtml: toHtml(text), marketing: isMarketing }];
    try {
      await send({ url: "/automations", body: { name: `${w.label}: ${subject.replace(/\{\{\s*([\w.]+)\s*(?:\|\s*([^}]*))?\}\}/g, (_, n, f) => f || n.split(".").pop()).trim()}`.slice(0, 120), description: "Created with Quick email", active: on, trigger, steps, reentryDays: w.reentry }, invalidates: ["Automations"] });
      toast.success(on ? "Done. This email now sends by itself." : "Saved, switched off."); onClose();
    } catch (er) { setErr(er.details ? er.details.map((d) => d.message).join(" · ") : er.message); } finally { setBusy(false); }
  };

  return (
    <Modal title="Quick email automation" width="max-w-2xl" onClose={onClose} footer={<><Check_ checked={on} onChange={setOn} label="Turn on now" /><span className="flex-1" /><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="quick-auto" loading={busy}>Save</Button></>}>
      <form id="quick-auto" onSubmit={save} className="space-y-4">
        <p className="text-[13px] text-ink-soft">Three questions: when should it send, what should it say, and how long should it wait. The CRM does the rest.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="1. Send this email when"><Select value={when} onChange={(e) => { setWhen(e.target.value); setMarketing(null); }}>{WHEN.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</Select></Field>
          <Field label="and wait"><Select value={wait} onChange={(e) => setWait(Number(e.target.value))}>{WAIT.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</Select></Field>
          {when === "tag" && <Field label="Tag name" className="sm:col-span-2"><Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="newsletter" /></Field>}
          {when === "quiet" && <Field label="Days without any activity" className="sm:col-span-2"><Input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} /></Field>}
        </div>
        <Field label="2. Subject"><Input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={w.transactional ? "We have your order #{{trigger.externalId}}" : "A note from us, {{firstName|friend}}"} /></Field>
        <Field label="3. Message" hint="Leave a blank line between paragraphs. Click a name below to drop in personal details.">
          <Textarea ref={msg} required rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Hi {{firstName|there}},\n\nThank you for ..."} />
        </Field>
        <div className="flex flex-wrap gap-1.5" aria-label="Insert a detail">
          {[...BASE_VARS, ...(w.vars ?? [])].map((v) => <button key={v} type="button" onClick={() => insert(v)} className="rounded-full border border-line bg-white px-2.5 py-1 font-mono text-[11px] hover:border-clay hover:text-clay">{`{{${v}}}`}</button>)}
        </div>
        <div className="rounded-lg border border-line bg-white p-3">
          <Check_ checked={isMarketing} onChange={setMarketing} label="This is a marketing email" />
          <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{isMarketing ? "Only sent to people who agreed to marketing, and it carries an unsubscribe link. Choose this for offers and newsletters." : "Sent to the customer even if they have not agreed to marketing. Use it only for messages about their own order or request."}</p>
        </div>
        {err && <p role="alert" className="rounded-md bg-bad/10 px-3 py-2 text-[13px] text-bad">{err}</p>}
      </form>
    </Modal>
  );
}
