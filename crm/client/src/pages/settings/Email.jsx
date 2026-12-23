import { useState } from "react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Field, Input, SkeletonRows, Check_ } from "../../components/ui.jsx";

const PROVIDERS = [
  { name: "Gmail", host: "smtp.gmail.com", port: 587, secure: false },
  { name: "Outlook / Microsoft 365", host: "smtp.office365.com", port: 587, secure: false },
  { name: "Zoho", host: "smtp.zoho.in", port: 587, secure: false },
  { name: "Brevo", host: "smtp-relay.brevo.com", port: 587, secure: false },
  { name: "SendGrid", host: "smtp.sendgrid.net", port: 587, secure: false, user: "apikey" },
  { name: "Amazon SES", host: "email-smtp.ap-south-1.amazonaws.com", port: 587, secure: false },
];

export default function Email() {
  const send = useSend(); const q = useGet("/emails/settings", undefined, { tag: "Settings" }); const d = q.data?.data;
  const [v, setV] = useState(null); const [busy, setBusy] = useState(""); const [test, setTest] = useState(""); const [errs, setErrs] = useState({});
  if (!d) return <SkeletonRows />;
  const c = d.config ?? {}; const f = v ?? { host: c.host ?? "", port: c.port ?? 587, secure: !!c.secure, user: c.user ?? "", pass: "", fromName: c.fromName ?? "", fromEmail: c.fromEmail ?? "", replyTo: c.replyTo ?? "" };
  const set = (k, x) => setV({ ...f, [k]: x });
  const body = () => Object.fromEntries(Object.entries({ ...f, port: Number(f.port) }).filter(([k, x]) => x !== "" && !(k === "pass" && !x)));
  const run = async (kind, fn, ok) => { setBusy(kind); setErrs({}); try { await fn(); toast.success(ok); } catch (e) { e.details ? setErrs(Object.fromEntries(e.details.map((x) => [x.path, x.message]))) : toast.error(e.message); } finally { setBusy(""); } };
  return (
    <div className="max-w-2xl space-y-5">
      <Card><CardHead title="Sending email" sub="Connect any SMTP service: your host, Postmark, SES, Gmail with an app password." action={<Badge tone={d.mode === "smtp" ? "ok" : "warn"}>{d.mode === "smtp" ? "Connected" : "Not delivering"}</Badge>} />
        {d.mode !== "smtp" && <p className="mx-4 mt-4 rounded-md bg-warn/12 px-3 py-2 text-[13px] text-warn">Until SMTP is set up, emails and campaigns are recorded in the CRM but not delivered.</p>}
        <div className="flex flex-wrap items-center gap-2 px-4 pt-4"><span className="text-[13px] text-ink-soft">Quick fill:</span>{PROVIDERS.map((p) => <button key={p.name} type="button" onClick={() => setV({ ...f, host: p.host, port: p.port, secure: p.secure, ...(p.user !== undefined && { user: p.user }) })} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium hover:border-clay hover:text-clay">{p.name}</button>)}</div>
        <p className="px-4 pt-2 text-xs leading-relaxed text-ink-soft">Pick your provider to fill the server details, then add your username and password. Gmail and Outlook need an <b>app password</b> (made in your account security settings), not your normal password.</p>
        <form className="grid gap-4 p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run("save", () => send({ url: "/emails/settings", method: "PUT", body: body(), invalidates: ["Settings"] }).then(() => setV(null)), "Email settings saved"); }}>
          <Field label="SMTP host" error={errs.host}><Input value={f.host} onChange={(e) => set("host", e.target.value)} placeholder="smtp.example.com" /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Port" error={errs.port}><Input type="number" value={f.port} onChange={(e) => set("port", e.target.value)} /></Field><div className="flex items-end pb-2"><Check_ checked={f.secure} onChange={(x) => set("secure", x)} label="Use TLS (465)" /></div></div>
          <Field label="Username"><Input value={f.user} onChange={(e) => set("user", e.target.value)} autoComplete="off" /></Field>
          <Field label="Password" hint={c.hasPass || c.pass ? "Saved. Leave blank to keep it." : undefined}><Input type="password" value={f.pass} onChange={(e) => set("pass", e.target.value)} autoComplete="new-password" /></Field>
          <Field label="From name" error={errs.fromName}><Input value={f.fromName} onChange={(e) => set("fromName", e.target.value)} /></Field>
          <Field label="From email" error={errs.fromEmail}><Input type="email" value={f.fromEmail} onChange={(e) => set("fromEmail", e.target.value)} /></Field>
          <Field label="Reply-to (optional)" error={errs.replyTo} className="sm:col-span-2"><Input type="email" value={f.replyTo} onChange={(e) => set("replyTo", e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" variant="primary" loading={busy === "save"}>Save</Button><Button loading={busy === "verify"} onClick={() => run("verify", () => send({ url: "/emails/settings/verify", body: {} }), "The server accepted the connection")}>Verify connection</Button></div></form></Card>
      <Card><CardHead title="Send a test email" /><form className="flex flex-wrap items-end gap-2 p-4" onSubmit={(e) => { e.preventDefault(); run("test", () => send({ url: "/emails/test", body: { to: test } }), `Test sent to ${test}`); }}><div className="min-w-60 flex-1"><Field label="To"><Input type="email" required value={test} onChange={(e) => setTest(e.target.value)} placeholder="you@yourshop.com" /></Field></div><Button type="submit" loading={busy === "test"}>Send test</Button></form></Card>
    </div>
  );
}
