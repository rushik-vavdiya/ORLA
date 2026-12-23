import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { api, useGet, useSend, request } from "../../api/api.js";
import { Button, Card, CardHead, Field, Input, Modal } from "../../components/ui.jsx";
import { download } from "../../lib/format.js";

export default function Danger({ owner }) {
  const w = useGet("/workspace", undefined, { tag: "Settings" }).data?.data; const send = useSend(); const nav = useNavigate(); const dispatch = useDispatch();
  const [open, setOpen] = useState(false); const [v, setV] = useState({ confirm: "", password: "" }); const [busy, setBusy] = useState(false); const [exp, setExp] = useState(false);
  return (
    <div className="max-w-2xl space-y-5">
      <Card><CardHead title="Export everything" sub="A JSON file with your workspace data. Secrets, key hashes and passwords are never included." /><div className="p-4"><Button icon={Download} loading={exp} disabled={!owner} onClick={async () => { setExp(true); try { const r = await request({ url: "/workspace/export" }); download(r.blob, `orla-crm-${w?.slug ?? "workspace"}.json`); } catch (e) { toast.error(e.message); } finally { setExp(false); } }}>Download workspace data</Button>{!owner && <p className="mt-2 text-xs text-ink-soft">Only an owner can export the workspace.</p>}</div></Card>
      <Card className="border-bad/40"><CardHead title="Delete this workspace" sub="Permanently removes all contacts, deals, orders, tickets, emails, keys and team accounts." /><div className="p-4"><Button variant="danger" icon={Trash2} disabled={!owner} onClick={() => setOpen(true)}>Delete workspace...</Button>{!owner && <p className="mt-2 text-xs text-ink-soft">Only an owner can delete the workspace.</p>}</div></Card>
      {open && <Modal title="Delete workspace" width="max-w-md" onClose={() => setOpen(false)} footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" loading={busy} disabled={v.confirm !== w?.slug || !v.password} onClick={async () => { setBusy(true); try { await send({ url: "/workspace", method: "DELETE", body: v }); dispatch(api.util.resetApiState()); toast.success("Workspace deleted"); nav("/register"); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }}>Delete forever</Button></>}><div className="space-y-3"><p className="text-[13px]">This cannot be undone. Integrations using your API keys stop working immediately. Consider exporting first.</p><Field label={`Type "${w?.slug}" to confirm`}><Input value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} autoComplete="off" /></Field><Field label="Your password"><Input type="password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} autoComplete="current-password" /></Field></div></Modal>}
    </div>
  );
}
