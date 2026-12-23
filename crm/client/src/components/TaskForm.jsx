import { useState } from "react";
import toast from "react-hot-toast";
import { useSend } from "../api/api.js";
import { Button, Field, Input, Modal, Select, Textarea } from "./ui.jsx";
import { ContactPicker, OwnerSelect } from "./pickers.jsx";
import { useAuth } from "../lib/auth.js";

const local = (d) => { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export default function TaskForm({ onClose, defaults, edit }) {
  const send = useSend(); const { user } = useAuth();
  const tomorrow = new Date(Date.now() + 864e5); tomorrow.setHours(10, 0, 0, 0);
  const [v, setV] = useState({ type: edit?.type ?? defaults?.type ?? "task", title: edit?.title ?? "", body: edit?.body ?? "", dueAt: edit?.dueAt ? local(new Date(edit.dueAt)) : local(tomorrow), contactId: edit?.contactId ?? defaults?.contactId ?? "", assigneeId: edit?.assigneeId ?? user?.id ?? "", repeat: edit?.recurrence?.freq ?? "", interval: edit?.recurrence?.interval ?? 1 });
  const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = async (e) => {
    e?.preventDefault(); setBusy(true); setErrs({});
    const body = { title: v.title, ...(v.body && { body: v.body }), dueAt: new Date(v.dueAt).toISOString(), ...(v.contactId && { contactId: v.contactId }), ...(v.assigneeId && { assigneeId: v.assigneeId }), ...(v.type === "task" && v.repeat && { recurrence: { freq: v.repeat, interval: Number(v.interval) || 1 } }) };
    try {
      if (edit) await send({ url: `/activities/${edit.id}`, method: "PATCH", body: { ...body, recurrence: v.type === "task" && v.repeat ? body.recurrence : null }, invalidates: ["Tasks", "Timeline"] });
      else await send({ url: "/activities", body: { type: v.type, ...body }, invalidates: ["Tasks", "Timeline", "Contact"] });
      toast.success(edit ? "Saved" : "Added"); onClose();
    } catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); }
  };
  return (
    <Modal title={edit ? "Edit task" : "New task, call or meeting"} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={submit}>{edit ? "Save" : "Add"}</Button></>}>
      <form onSubmit={submit} className="space-y-3">
        {!edit && <Field label="Type"><Select value={v.type} onChange={set("type")}><option value="task">Task</option><option value="call">Call</option><option value="meeting">Meeting</option></Select></Field>}
        <Field label="Title" error={errs.title}><Input value={v.title} onChange={set("title")} autoFocus placeholder="e.g. Send sample swatches" /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Due" error={errs.dueAt}><Input type="datetime-local" value={v.dueAt} onChange={set("dueAt")} /></Field><Field label="Assigned to"><OwnerSelect value={v.assigneeId} onChange={(x) => setV({ ...v, assigneeId: x })} /></Field></div>
        <Field label="Contact"><ContactPicker value={v.contactId} onChange={(x) => setV({ ...v, contactId: x })} /></Field>
        {v.type === "task" && <div className="grid grid-cols-2 gap-3"><Field label="Repeat"><Select value={v.repeat} onChange={set("repeat")}><option value="">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select></Field>{v.repeat && <Field label="Every (n)"><Input type="number" min="1" max="365" value={v.interval} onChange={set("interval")} /></Field>}</div>}
        <Field label="Notes"><Textarea rows={3} value={v.body} onChange={set("body")} /></Field>
        <button hidden type="submit" />
      </form>
    </Modal>
  );
}
