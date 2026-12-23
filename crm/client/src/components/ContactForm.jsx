import { useState } from "react";
import toast from "react-hot-toast";
import { useSend } from "../api/api.js";
import { Button, Field, Input, Modal, Select, Check_ } from "./ui.jsx";
import { OwnerSelect } from "./pickers.jsx";
import { humanize } from "../lib/format.js";

export const STAGES = ["subscriber", "lead", "mql", "sql", "customer", "churned"];

export default function ContactForm({ onClose, onSaved, initial }) {
  const send = useSend();
  const [v, setV] = useState({ email: "", firstName: "", lastName: "", phone: "", city: "", country: "", source: "manual", lifecycleStage: "lead", ownerId: "", marketing: false, ...initial });
  const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const body = Object.fromEntries(Object.entries({ email: v.email, firstName: v.firstName, lastName: v.lastName, phone: v.phone, city: v.city, country: v.country, source: v.source, lifecycleStage: v.lifecycleStage, ...(v.ownerId && { ownerId: v.ownerId }), ...(v.marketing && { consent: { marketing: true } }) }).filter(([, x]) => x !== ""));
    try { const r = await send({ url: "/contacts", body, invalidates: ["Contacts", "Segments", "Reports"] }); toast.success("Contact saved"); onSaved?.(r.data); onClose(); }
    catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); }
  };
  return (
    <Modal title="New contact" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={submit}>Save contact</Button></>}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Email" error={errs.email} className="col-span-2"><Input type="email" value={v.email} onChange={set("email")} required autoFocus /></Field>
        <Field label="First name" error={errs.firstName}><Input value={v.firstName} onChange={set("firstName")} /></Field>
        <Field label="Last name" error={errs.lastName}><Input value={v.lastName} onChange={set("lastName")} /></Field>
        <Field label="Phone" error={errs.phone}><Input value={v.phone} onChange={set("phone")} /></Field>
        <Field label="Source"><Input value={v.source} onChange={set("source")} /></Field>
        <Field label="City"><Input value={v.city} onChange={set("city")} /></Field>
        <Field label="Country"><Input value={v.country} onChange={set("country")} /></Field>
        <Field label="Lifecycle stage"><Select value={v.lifecycleStage} onChange={set("lifecycleStage")}>{STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></Field>
        <Field label="Owner"><OwnerSelect value={v.ownerId} onChange={(x) => setV({ ...v, ownerId: x })} allowNone noneLabel="Me / unassigned" /></Field>
        <div className="col-span-2"><Check_ checked={v.marketing} onChange={(x) => setV({ ...v, marketing: x })} label="This person agreed to receive marketing email" /><p className="mt-1 text-xs text-ink-soft">Only tick this if you have their consent. Campaigns skip everyone else.</p></div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
