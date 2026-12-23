import { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { api, useSend } from "../api/api.js";
import { Button, Field, Input } from "../components/ui.jsx";

function Shell({ title, sub, children, foot }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between bg-ink p-12 text-ivory lg:flex">
        <p className="eyebrow !text-ivory/60">Orla</p>
        <div><h1 className="font-editorial text-[84px] leading-[0.95]">Every customer,<br />one ledger.</h1><p className="mt-6 max-w-md text-sm leading-relaxed text-ivory/70">Contacts, orders, conversations and tickets from your storefront, joined into one timeline your whole team can act on.</p></div>
        <p className="text-xs text-ivory/50">ORLA CRM</p>
      </aside>
      <section className="grid place-items-center px-5 py-12">
        <div className="w-full max-w-sm">
          <span aria-hidden className="mb-8 grid size-9 place-items-center rounded-md bg-ink font-editorial text-xl text-ivory lg:hidden">O</span>
          <h2 className="font-editorial text-4xl">{title}</h2><p className="mb-6 mt-1.5 text-[13px] text-ink-soft">{sub}</p>
          {children}<p className="mt-6 text-center text-[13px] text-ink-soft">{foot}</p>
        </div>
      </section>
    </main>
  );
}

function useAuthForm(url, after) {
  const send = useSend(); const dispatch = useDispatch(); const nav = useNavigate();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  return { busy, err, submit: async (body) => {
    setBusy(true); setErr(null);
    try { await send({ url, body }); dispatch(api.util.resetApiState()); nav(after ?? "/", { replace: true }); }
    catch (e) { setErr(e); if (!e.details) toast.error(e.message); } finally { setBusy(false); }
  } };
}
const fieldErr = (err, key) => err?.details?.find?.((d) => d.path === key)?.message;

export function Login() {
  const loc = useLocation();
  const f = useAuthForm("/auth/login", loc.state?.from);
  const [v, setV] = useState({ email: "", password: "" });
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <Shell title="Sign in" sub="Welcome back. Use your work email." foot={<>New here? <Link className="text-clay underline" to="/register">Create a workspace</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); f.submit(v); }} className="space-y-4" noValidate>
        <Field label="Email" error={fieldErr(f.err, "email")}><Input type="email" autoComplete="username" value={v.email} onChange={set("email")} required autoFocus /></Field>
        <Field label="Password" error={fieldErr(f.err, "password")}><Input type="password" autoComplete="current-password" value={v.password} onChange={set("password")} required /></Field>
        {f.err && !f.err.details && <p role="alert" className="text-[13px] text-bad">{f.err.message}</p>}
        <Button type="submit" variant="primary" size="lg" loading={f.busy} className="w-full">Sign in</Button>
      </form>
    </Shell>
  );
}

export function Register() {
  const f = useAuthForm("/auth/register");
  const [v, setV] = useState({ workspace: "", name: "", email: "", password: "" });
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <Shell title="Create a workspace" sub="You become the owner. Invite your team afterwards." foot={<>Already have one? <Link className="text-clay underline" to="/login">Sign in</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); f.submit(v); }} className="space-y-4" noValidate>
        <Field label="Workspace name" error={fieldErr(f.err, "workspace")}><Input value={v.workspace} onChange={set("workspace")} required autoFocus /></Field>
        <Field label="Your name" error={fieldErr(f.err, "name")}><Input value={v.name} onChange={set("name")} autoComplete="name" required /></Field>
        <Field label="Work email" error={fieldErr(f.err, "email")}><Input type="email" value={v.email} onChange={set("email")} autoComplete="email" required /></Field>
        <Field label="Password" hint="At least 8 characters." error={fieldErr(f.err, "password")}><Input type="password" value={v.password} onChange={set("password")} autoComplete="new-password" required /></Field>
        {f.err && !f.err.details && <p role="alert" className="text-[13px] text-bad">{f.err.message}</p>}
        <Button type="submit" variant="primary" size="lg" loading={f.busy} className="w-full">Create workspace</Button>
      </form>
    </Shell>
  );
}

export function AcceptInvite() {
  const [sp] = useSearchParams();
  const f = useAuthForm("/auth/accept-invite");
  const [v, setV] = useState({ name: "", password: "" });
  const token = sp.get("token") ?? "";
  return (
    <Shell title="Join your team" sub="Choose a password to activate your account." foot={<Link className="text-clay underline" to="/login">Back to sign in</Link>}>
      <form onSubmit={(e) => { e.preventDefault(); f.submit({ token, password: v.password, ...(v.name && { name: v.name }) }); }} className="space-y-4" noValidate>
        {!token && <p role="alert" className="text-[13px] text-bad">This invite link is missing its token. Ask your admin to send it again.</p>}
        <Field label="Your name (optional)"><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" /></Field>
        <Field label="Password" hint="At least 8 characters." error={fieldErr(f.err, "password")}><Input type="password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} autoComplete="new-password" required /></Field>
        {f.err && !f.err.details && <p role="alert" className="text-[13px] text-bad">{f.err.message}</p>}
        <Button type="submit" variant="primary" size="lg" loading={f.busy} disabled={!token} className="w-full">Activate account</Button>
      </form>
    </Shell>
  );
}
