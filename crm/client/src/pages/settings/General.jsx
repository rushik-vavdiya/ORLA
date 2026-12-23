import { useState } from "react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Field, Input, SkeletonRows, Check_ } from "../../components/ui.jsx";

export default function General({ admin }) {
  const send = useSend(); const q = useGet("/workspace", undefined, { tag: "Settings" }); const ai = useGet("/ai/status", undefined, { tag: "Ai" });
  const w = q.data?.data; const [v, setV] = useState(null); const [busy, setBusy] = useState(false); const [errs, setErrs] = useState({});
  if (!w) return <SkeletonRows />;
  const f = v ?? { name: w.name, accent: w.branding?.accent ?? "#9A4E32", logoUrl: w.branding?.logoUrl ?? "", retentionDays: w.retentionDays, cartAbandonMinutes: w.cartAbandonMinutes };
  const set = (k, x) => setV({ ...f, [k]: x });
  const save = async (e) => { e.preventDefault(); setBusy(true); setErrs({}); try { await send({ url: "/workspace", method: "PATCH", body: { name: f.name, accent: f.accent, logoUrl: f.logoUrl, retentionDays: Number(f.retentionDays), cartAbandonMinutes: Number(f.cartAbandonMinutes) }, invalidates: ["Settings", "Me"] }); toast.success("Settings saved"); setV(null); } catch (er) { er.details ? setErrs(Object.fromEntries(er.details.map((d) => [d.path, d.message]))) : toast.error(er.message); } finally { setBusy(false); } };
  const a = ai.data?.data;
  return (
    <div className="max-w-2xl space-y-5">
      <Card><CardHead title="Workspace" sub={`Workspace id: ${w.slug}`} /><form onSubmit={save} className="space-y-4 p-4">
        <Field label="Name" error={errs.name}><Input value={f.name} onChange={(e) => set("name", e.target.value)} disabled={!admin} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Accent colour" error={errs.accent}><div className="flex gap-2"><input type="color" aria-label="Pick accent colour" value={f.accent} onChange={(e) => set("accent", e.target.value)} disabled={!admin} className="h-9 w-12 cursor-pointer rounded border border-line bg-white p-0.5" /><Input value={f.accent} onChange={(e) => set("accent", e.target.value)} disabled={!admin} /></div></Field><Field label="Logo URL" error={errs.logoUrl} hint="https only. Shown in emails."><Input type="url" value={f.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} disabled={!admin} placeholder="https://" /></Field></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Keep page views and events for (days)" error={errs.retentionDays} hint="Older website events are deleted nightly. Orders, notes and emails are kept."><Input type="number" min="30" max="3650" value={f.retentionDays} onChange={(e) => set("retentionDays", e.target.value)} disabled={!admin} /></Field><Field label="Cart counts as abandoned after (minutes)" error={errs.cartAbandonMinutes}><Input type="number" min="5" value={f.cartAbandonMinutes} onChange={(e) => set("cartAbandonMinutes", e.target.value)} disabled={!admin} /></Field></div>
        {admin && <Button type="submit" variant="primary" loading={busy}>Save settings</Button>}</form></Card>
      <Card><CardHead title="AI assistance" sub="Summaries, next steps, drafted emails and plain-language search." />
        <div className="space-y-3 p-4 text-[13px]">{!a ? <div className="skeleton h-8" /> : !a.available ? <p className="text-ink-soft">No AI provider is configured on the server, so these features are hidden. An administrator sets <code className="rounded bg-ink/6 px-1">AI_PROVIDER</code> and <code className="rounded bg-ink/6 px-1">AI_API_KEY</code> in the server environment.</p> : <>
          <p>Provider: <b>{a.provider}</b> ({a.model}). <Badge tone={a.enabled ? "ok" : "neutral"}>{a.enabled ? "On" : "Off"}</Badge></p>
          <Check_ checked={a.enabled} disabled={!admin} onChange={(x) => send({ url: "/ai/settings", method: "PUT", body: { enabled: x }, invalidates: ["Ai"] }).then(() => toast.success(x ? "AI turned on" : "AI turned off")).catch((e) => toast.error(e.message))} label="Let my team use AI features" />
          <p className="text-xs text-ink-soft">When on, the contact being worked on is sent to {a.provider} to produce the answer. Nothing else leaves your workspace.</p></>}</div></Card>
    </div>
  );
}
