import { useState } from "react";
import { Plus, Copy, UserX, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Field, Input, Modal, Select, Table, Time } from "../../components/ui.jsx";
import { useAuth } from "../../lib/auth.js";
import { humanize } from "../../lib/format.js";

const ROLES = ["owner", "admin", "manager", "agent", "viewer"];
const DESC = { owner: "Everything, including billing-level actions and deleting the workspace.", admin: "Manage settings, keys, team and all data.", manager: "See and edit all records, send email, export.", agent: "Work on their own and unassigned records.", viewer: "Read only." };

export default function Team() {
  const { isAdmin, user } = useAuth(); const send = useSend(); const q = useGet("/team", undefined, { tag: "Team" }); const [m, setM] = useState(null);
  const patch = (u, body, msg) => send({ url: `/team/${u.id}`, method: "PATCH", body, invalidates: ["Team"] }).then(() => toast.success(msg)).catch((e) => toast.error(e.message));
  return (
    <Card><CardHead title="Team" sub="Roles decide what each person can see and change." action={isAdmin && <Button size="sm" variant="primary" icon={Plus} onClick={() => setM({ invite: true })}>Invite teammate</Button>} />
      <Table loading={q.isLoading} rows={q.data?.data} cols={[
        { key: "n", label: "Person", render: (u) => <div><b>{u.name}</b>{u.id === user?.id && <span className="ml-1.5 text-xs text-ink-soft">(you)</span>}<p className="text-xs text-ink-soft">{u.email}</p></div> },
        { key: "r", label: "Role", render: (u) => isAdmin && u.id !== user?.id ? <div className="w-32"><Select aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => patch(u, { role: e.target.value }, "Role updated")}>{ROLES.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</Select></div> : <Badge tone="clay">{humanize(u.role)}</Badge> },
        { key: "s", label: "Status", render: (u) => (u.pending ? <Badge tone="warn">Invited</Badge> : u.active ? <Badge tone="ok">Active</Badge> : <Badge>Deactivated</Badge>) },
        { key: "a", label: "", render: (u) => isAdmin && u.id !== user?.id && <div className="flex justify-end gap-1">{u.pending && <Button size="sm" onClick={() => send({ url: `/team/${u.id}/reinvite`, body: {} }).then((r) => setM({ link: r.inviteUrl, email: u.email })).catch((e) => toast.error(e.message))}>New link</Button>}{!u.pending && (u.active ? <Button size="sm" variant="ghost" icon={UserX} onClick={() => patch(u, { active: false }, `${u.name} can no longer sign in`)}>Deactivate</Button> : <Button size="sm" variant="ghost" icon={UserCheck} onClick={() => patch(u, { active: true }, "Reactivated")}>Reactivate</Button>)}</div> }]} />
      <ul className="grid gap-px border-t border-line bg-line text-xs text-ink-soft sm:grid-cols-5">{ROLES.map((r) => <li key={r} className="bg-white p-3"><b className="text-ink">{humanize(r)}</b><br />{DESC[r]}</li>)}</ul>
      {m?.invite && <Invite onClose={() => setM(null)} onLink={(l, e) => setM({ link: l, email: e })} />}
      {m?.link && <Modal title="Invite link" width="max-w-lg" onClose={() => setM(null)} footer={<Button variant="primary" onClick={() => setM(null)}>Done</Button>}><p className="mb-3 text-[13px]">Send this link to <b>{m.email}</b>. It works once and expires in 7 days. The CRM does not email it for you, and it will not be shown again.</p><div className="flex gap-2"><Input readOnly value={m.link} onFocus={(e) => e.target.select()} aria-label="Invite link" /><Button icon={Copy} onClick={() => navigator.clipboard.writeText(m.link).then(() => toast.success("Copied"))}>Copy</Button></div></Modal>}
    </Card>
  );
}
function Invite({ onClose, onLink }) {
  const send = useSend(); const [v, setV] = useState({ name: "", email: "", role: "agent" }); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const go = async (e) => { e?.preventDefault(); setBusy(true); setErrs({}); try { const r = await send({ url: "/team/invite", body: v, invalidates: ["Team"] }); onLink(r.inviteUrl, v.email); } catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); } };
  return <Modal title="Invite a teammate" width="max-w-md" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={go}>Create invite</Button></>}><form onSubmit={go} className="space-y-3"><Field label="Name" error={errs.name}><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field><Field label="Email" error={errs.email}><Input type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field><Field label="Role" hint={DESC[v.role]}><Select value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>{ROLES.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</Select></Field><button hidden type="submit" /></form></Modal>;
}
