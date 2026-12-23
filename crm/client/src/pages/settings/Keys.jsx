import { useState } from "react";
import { Plus, Copy, RotateCw, Ban, KeyRound, Check } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Confirm, Empty, Field, Input, Modal, Select, SkeletonRows, Table, Textarea, Time, Check_ } from "../../components/ui.jsx";
import { dateTime, day, humanize } from "../../lib/format.js";

export function SecretShown({ title, secret, note, onClose }) {
  const [copied, setCopied] = useState(false);
  return <Modal title={title} width="max-w-xl" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>I have saved it</Button>}>
    <p className="mb-3 rounded-md bg-warn/12 px-3 py-2 text-[13px] text-warn">Copy it now. For your security it is never shown again, and only a hash is stored.</p>
    <div className="flex gap-2"><Input readOnly aria-label="Secret" value={secret} onFocus={(e) => e.target.select()} className="font-mono text-xs" /><Button icon={copied ? Check : Copy} onClick={() => navigator.clipboard.writeText(secret).then(() => { setCopied(true); toast.success("Copied"); })}>{copied ? "Copied" : "Copy"}</Button></div>
    {note && <p className="mt-3 text-[13px] text-ink-soft">{note}</p>}</Modal>;
}

export default function Keys() {
  const send = useSend(); const q = useGet("/keys", undefined, { tag: "Keys" }); const [m, setM] = useState(null);
  const status = (k) => (k.revokedAt ? <Badge tone="bad">Revoked</Badge> : k.expiresAt && new Date(k.expiresAt) < new Date() ? <Badge tone="warn">Expired</Badge> : k.expiresAt ? <Badge tone="warn">Expires {day(k.expiresAt)}</Badge> : <Badge tone="ok">Active</Badge>);
  return (
    <Card><CardHead title="API keys" sub="Let your store or any server talk to this CRM. Secret keys stay on your server. Publishable keys are for the browser." action={<Button size="sm" variant="primary" icon={Plus} onClick={() => setM({ create: true })}>New key</Button>} />
      {q.isLoading ? <SkeletonRows /> : <Table rows={q.data?.data} empty={<Empty icon={KeyRound} title="No API keys" body="Create one to start sending contacts, orders and events." action={<Button variant="primary" onClick={() => setM({ create: true })}>New key</Button>} />} cols={[
        { key: "n", label: "Key", render: (k) => <div><b>{k.name}</b><p className="font-mono text-xs text-ink-soft">{k.prefix}_...{k.last4}</p></div> }, { key: "k", label: "Type", render: (k) => <Badge tone={k.kind === "publishable" ? "clay" : "neutral"}>{k.kind === "publishable" ? "Publishable" : "Secret"}</Badge> },
        { key: "sc", label: "Scopes", render: (k) => <span className="line-clamp-2 max-w-60 text-xs text-ink-soft">{k.scopes.join(", ")}</span> }, { key: "s", label: "Status", render: (k) => status(k) },
        { key: "u", label: "Last used", render: (k) => (k.lastUsedAt ? <Time value={k.lastUsedAt} /> : <span className="text-ink-soft">never</span>) }, { key: "c", label: "Requests", className: "tnum", render: (k) => k.usageCount ?? 0 },
        { key: "a", label: "", render: (k) => !k.revokedAt && <div className="flex justify-end gap-1"><Button size="sm" icon={RotateCw} onClick={() => setM({ rotate: k })}>Rotate</Button><Button size="sm" variant="ghost" icon={Ban} aria-label={`Revoke ${k.name}`} onClick={() => setM({ revoke: k })}>Revoke</Button></div> }]} />}
      {m?.create && <Create onClose={() => setM(null)} onKey={(key) => setM({ shown: key, title: "Your new API key" })} />}
      {m?.rotate && <Rotate k={m.rotate} onClose={() => setM(null)} onKey={(key, until) => setM({ shown: key, title: "Your new API key", note: until ? `The old key keeps working until ${dateTime(until)}. Switch your server to the new one before then.` : "The old key stopped working immediately." })} />}
      {m?.shown && <SecretShown title={m.title} secret={m.shown} note={m.note} onClose={() => setM(null)} />}
      {m?.revoke && <Confirm danger title={`Revoke "${m.revoke.name}"?`} body="Anything using this key stops working at once, and it cannot be turned back on. Create a new key if you still need access." confirm="Revoke key" onClose={() => setM(null)} onConfirm={async () => { await send({ url: `/keys/${m.revoke.id}/revoke`, body: {}, invalidates: ["Keys"] }); toast.success("Key revoked"); }} />}
    </Card>
  );
}

function Create({ onClose, onKey }) {
  const send = useSend(); const sc = useGet("/keys/scopes", undefined, { tag: "Keys" }); const all = sc.data?.data?.scopes ?? []; const pub = sc.data?.data?.publishable ?? [];
  const [v, setV] = useState({ name: "", kind: "secret", scopes: ["contacts:upsert", "events:write", "orders:write", "carts:write", "tickets:write"], origins: "", ips: "", expires: "", rate: 600 });
  const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  const list = v.kind === "publishable" ? pub : all;
  const toggle = (s) => setV({ ...v, scopes: v.scopes.includes(s) ? v.scopes.filter((x) => x !== s) : [...v.scopes, s] });
  const lines = (t) => t.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
  const go = async () => { setBusy(true); setErrs({}); try { const r = await send({ url: "/keys", body: { name: v.name, kind: v.kind, scopes: v.scopes.filter((s) => list.includes(s)), allowedOrigins: lines(v.origins), ipAllowlist: lines(v.ips), rateLimitPerMin: Number(v.rate), ...(v.expires && { expiresAt: new Date(v.expires + "T23:59:59").toISOString() }) }, invalidates: ["Keys"] }); onKey(r.key); } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((d) => [d.path, d.message]))) : toast.error(e.message); } finally { setBusy(false); } };
  return <Modal title="New API key" width="max-w-xl" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!v.name.trim()} onClick={go}>Create key</Button></>}><div className="space-y-4">
    <Field label="Name" error={errs.name} hint="So you can tell it apart later, e.g. Orla storefront"><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field>
    <Field label="Type"><Select value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value, scopes: e.target.value === "publishable" ? ["events:write", "contacts:upsert"] : v.scopes })}><option value="secret">Secret (server side)</option><option value="publishable">Publishable (browser, locked to your domains)</option></Select></Field>
    <fieldset><legend className="mb-1.5 text-xs font-medium">What it may do</legend>{errs.scopes && <p role="alert" className="mb-1 text-xs text-bad">{errs.scopes}</p>}<div className="grid gap-1.5 sm:grid-cols-2">{list.map((s) => <Check_ key={s} checked={v.scopes.includes(s)} onChange={() => toggle(s)} label={<code className="text-xs">{s}</code>} />)}</div></fieldset>
    {v.kind === "publishable" && <Field label="Allowed origins" error={errs.allowedOrigins} hint="Required. One per line, e.g. https://shop.example.com"><Textarea rows={2} value={v.origins} onChange={(e) => setV({ ...v, origins: e.target.value })} /></Field>}
    <details className="text-[13px]"><summary className="cursor-pointer text-ink-soft">Extra limits (optional)</summary><div className="mt-3 space-y-3"><Field label="IP allowlist" error={errs.ipAllowlist} hint="Only these addresses or CIDR ranges may use the key. Blank means any."><Textarea rows={2} value={v.ips} onChange={(e) => setV({ ...v, ips: e.target.value })} placeholder="203.0.113.7, 198.51.100.0/24" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Expires on"><Input type="date" value={v.expires} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setV({ ...v, expires: e.target.value })} /></Field><Field label="Requests per minute" error={errs.rateLimitPerMin}><Input type="number" min="1" value={v.rate} onChange={(e) => setV({ ...v, rate: e.target.value })} /></Field></div></div></details>
  </div></Modal>;
}
function Rotate({ k, onClose, onKey }) {
  const send = useSend(); const [grace, setGrace] = useState(1440); const [busy, setBusy] = useState(false);
  return <Modal title={`Rotate "${k.name}"`} width="max-w-md" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={async () => { setBusy(true); try { const r = await send({ url: `/keys/${k.id}/rotate`, body: { graceMinutes: Number(grace) }, invalidates: ["Keys"] }); onKey(r.key, r.oldKeyExpiresAt); } catch (e) { toast.error(e.message); } finally { setBusy(false); } }}>Rotate key</Button></>}>
    <p className="mb-3 text-[13px] text-ink-soft">A new key with the same settings is created. Give your server time to switch over: the old key keeps working for the period below.</p>
    <Field label="Keep the old key working for"><Select value={grace} onChange={(e) => setGrace(e.target.value)}><option value="0">Not at all (switch now)</option><option value="60">1 hour</option><option value="1440">24 hours</option><option value="10080">7 days</option></Select></Field></Modal>;
}
void humanize;
