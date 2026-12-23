import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, PlugZap, Check } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../../api/api.js";
import { Badge, Button, Card, CardHead, Empty, Field, Input, Table, Tabs, Time } from "../../components/ui.jsx";
import { Pager, usePager } from "../../components/Pager.jsx";
import { API_URL } from "../../api/api.js";

const base = () => `${location.origin}/api/crm/v1`;
const SNIPPETS = (b) => ({
  curl: `curl -X POST ${b}/contacts/upsert \\
  -H "Authorization: Bearer $CRM_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"asha@example.com","firstName":"Asha","tags":["newsletter"]}'

# Send an order (safe to retry: the same Idempotency-Key never creates two)
curl -X POST ${b}/orders \\
  -H "Authorization: Bearer $CRM_API_KEY" \\
  -H "Idempotency-Key: order-1001-placed" \\
  -H "Content-Type: application/json" \\
  -d '{"externalId":"1001","status":"paid","total":2499,"contact":{"email":"asha@example.com"},"items":[{"sku":"SHIRT-1","name":"Linen shirt","qty":1,"price":2499}]}'`,
  node: `import { OrlaCRM } from "orla-crm-sdk";

const crm = new OrlaCRM({ apiKey: process.env.CRM_API_KEY, baseUrl: "${API_URL || location.origin}" });

await crm.contacts.upsert({ email: "asha@example.com", firstName: "Asha", tags: ["newsletter"] });
await crm.events.track({ type: "wishlist_added", contact: { email: "asha@example.com" }, properties: { sku: "SHIRT-1" } });
await crm.orders.upsert({ externalId: "1001", status: "paid", total: 2499, contact: { email: "asha@example.com" },
  items: [{ sku: "SHIRT-1", name: "Linen shirt", qty: 1, price: 2499 }] }, { idempotencyKey: "order-1001-paid" });

// For production, wrap it so the CRM can never slow down or break your shop:
// import { ResilientCRM } from "orla-crm-sdk/resilient";  (timeouts, retries, circuit breaker)`,
  python: `import os, requests

BASE = "${b}"
H = {"Authorization": f"Bearer {os.environ['CRM_API_KEY']}", "Content-Type": "application/json"}

r = requests.post(f"{BASE}/contacts/upsert", headers=H, timeout=5,
                  json={"email": "asha@example.com", "firstName": "Asha", "tags": ["newsletter"]})
r.raise_for_status()

requests.post(f"{BASE}/events", timeout=5, headers={**H, "Idempotency-Key": "evt-123"},
              json={"type": "wishlist_added", "contact": {"email": "asha@example.com"}, "properties": {"sku": "SHIRT-1"}})`,
  browser: `<!-- Publishable key (orla_pub_...) only: it can send events and upsert contacts, and only from your allowed origins. -->
<script type="module">
  import { OrlaCRM } from "${location.origin}/sdk/index.js";
  const crm = new OrlaCRM({ apiKey: "orla_pub_xxxxxxxx_xxxxxxxx", baseUrl: "${API_URL || location.origin}" });
  crm.events.track({ type: "page_view", contact: { email: currentUserEmail }, properties: { path: location.pathname } });
</script>`,
  webhook: `import { verifyWebhook } from "orla-crm-sdk/webhooks";
import express from "express";

const app = express();
app.post("/crm-webhook", express.raw({ type: "application/json" }), (req, res) => {
  // throws if the signature is wrong or older than 5 minutes
  const event = verifyWebhook(req.body, req.header("X-Orla-Signature"), process.env.CRM_WEBHOOK_SECRET);
  console.log(event.type, event.data);
  res.sendStatus(200);
});`,
});

function Code({ text }) {
  const [c, setC] = useState(false);
  return <div className="relative"><pre className="max-h-[360px] overflow-auto rounded-lg border border-line bg-ink p-4 text-xs leading-relaxed text-ivory"><code>{text}</code></pre><button aria-label="Copy code" onClick={() => navigator.clipboard.writeText(text).then(() => { setC(true); setTimeout(() => setC(false), 1500); })} className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-ivory/15 px-2 py-1 text-[11px] text-ivory hover:bg-ivory/25">{c ? <Check className="size-3" /> : <Copy className="size-3" />}{c ? "Copied" : "Copy"}</button></div>;
}

const ENDPOINTS = [["GET", "/health", "No key needed. Is the API up?"], ["GET", "/me", "Which workspace and scopes does this key have?"], ["POST", "/contacts/upsert", "Create or update by email or externalId (contacts:upsert)"], ["GET", "/contacts", "List and filter (contacts:read)"], ["POST", "/events", "Track a custom event, Idempotency-Key supported (events:write)"], ["POST", "/orders", "Create or update an order (orders:write)"], ["POST", "/carts", "Update a cart; abandoned carts are detected for you (carts:write)"], ["POST", "/deals", "Create a deal (deals:write)"], ["POST", "/tickets", "Open a support ticket (tickets:write)"], ["POST", "/tags", "Add tags to a contact (tags:write)"]];

export default function Developers() {
  const send = useSend(); const [lang, setLang] = useState("curl"); const [key, setKey] = useState(""); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false);
  const pager = usePager("req"); const reqs = useGet("/developers/requests", { limit: 15, cursor: pager.cursor }, { tag: "Requests", poll: 10000 });
  const sn = SNIPPETS(base());
  const test = async (e) => { e.preventDefault(); setBusy(true); setRes(null); try { setRes((await send({ url: "/developers/test-connection", body: { apiKey: key.trim() } })).data); } catch (er) { toast.error(er.message); } finally { setBusy(false); } };
  return (
    <div className="space-y-5">
      <Card><CardHead title="Connect a project in 5 steps" sub="Want copy-and-paste code? Open the step-by-step guide." action={<Link to="/docs" className="text-[13px] font-medium text-clay underline underline-offset-2">Open the guide</Link>} /><ol className="list-decimal space-y-1.5 px-9 py-4 text-[13px] leading-relaxed"><li>Open <b>API keys</b> and create a secret key with only the scopes you need.</li><li>Copy it into your server's environment as <code className="rounded bg-ink/6 px-1">CRM_API_KEY</code>. Never put it in browser code.</li><li>Install the SDK: <code className="rounded bg-ink/6 px-1">npm i orla-crm-sdk</code> (or call the REST API directly).</li><li>Send a contact, an order and an event with the snippets below.</li><li>Paste the key into <b>Test connection</b>, then watch the requests arrive in the log, and the contact appear live in Contacts.</li></ol></Card>
      <Card><CardHead title="Code snippets" sub={`Base URL: ${base()}`} /><Tabs className="px-2" value={lang} onChange={setLang} tabs={[{ key: "curl", label: "curl" }, { key: "node", label: "Node.js" }, { key: "python", label: "Python" }, { key: "browser", label: "Browser" }, { key: "webhook", label: "Verify webhooks" }]} /><div className="p-4"><Code text={sn[lang]} /></div></Card>
      <Card><CardHead title="Test connection" sub="Paste a key to check it. It is checked on the server and never stored." /><form onSubmit={test} className="space-y-3 p-4"><div className="flex flex-wrap items-end gap-2"><div className="min-w-64 flex-1"><Field label="API key"><Input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="orla_live_..." className="font-mono" /></Field></div><Button type="submit" variant="primary" icon={PlugZap} loading={busy} disabled={!key.trim()}>Test</Button></div>
        {res && (res.valid ? <div role="status" className="rounded-lg border border-ok/40 bg-ok/8 p-3 text-[13px]"><p className="font-medium text-ok">Valid key: {res.name}</p><p className="mt-1 text-ink-soft">{res.kind === "publishable" ? "Publishable" : "Secret"} · scopes: {res.scopes.join(", ")}{res.lastUsedAt ? " · last used " : ""}{res.lastUsedAt && <Time value={res.lastUsedAt} />}</p></div> : <p role="alert" className="rounded-lg border border-bad/40 bg-bad/8 p-3 text-[13px] text-bad">{res.reason}</p>)}</form></Card>
      <Card><CardHead title="Endpoints" sub="All under /api/crm/v1 with Authorization: Bearer <key>" /><ul className="divide-y divide-line">{ENDPOINTS.map(([m, p, d]) => <li key={p + m} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[13px]"><Badge tone={m === "GET" ? "neutral" : "clay"} className="w-12 justify-center">{m}</Badge><code className="text-xs">{p}</code><span className="text-ink-soft">{d}</span></li>)}</ul></Card>
      <Card><CardHead title="Recent API requests" sub="Every call made with your keys, newest first. Refused calls included." />
        <Table loading={reqs.isLoading} rows={reqs.data?.data} rowKey={(r) => r.id ?? r._id} empty={<Empty title="No requests yet" body="Make a call with one of your keys and it appears here within seconds." />} cols={[{ key: "t", label: "When", render: (r) => <Time value={r.at} /> }, { key: "m", label: "Request", render: (r) => <code className="text-xs">{r.method} {r.path}</code> }, { key: "s", label: "Status", render: (r) => <Badge tone={r.status < 300 ? "ok" : r.status < 500 ? "warn" : "bad"}>{r.status}</Badge> }, { key: "k", label: "Key", render: (r) => <code className="text-xs">{r.keyPrefix}</code> }, { key: "d", label: "Time", className: "tnum", render: (r) => (r.durationMs != null ? `${r.durationMs} ms` : "-") }, { key: "i", label: "IP", render: (r) => r.ip }]} />
        <Pager pager={pager} nextCursor={reqs.data?.nextCursor} loading={reqs.isFetching} /></Card>
    </div>
  );
}
