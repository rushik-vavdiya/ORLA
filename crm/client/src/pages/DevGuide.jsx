import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader, Segmented } from "../components/ui.jsx";
import { highlight } from "../lib/highlight.jsx";
import { API_URL } from "../api/api.js";

const origin = () => API_URL || location.origin;

/* ------------------------------------------------------------------ snippets */

const ENV = (b) => `# Add these two lines to your project's environment (.env)
CRM_API_KEY=orla_live_xxxxxxxx_paste_your_secret_key_here
CRM_BASE_URL=${b}`;

const HELPER = {
  node: { file: "crm.js", lang: "JavaScript", text: `// crm.js  -  paste this file into your project. Needs Node 18+ (nothing to install).
// Every function is safe to call anywhere: it never throws and never blocks your page for more than 4 seconds.
const KEY = process.env.CRM_API_KEY;
const BASE = process.env.CRM_BASE_URL;

async function call(path, body) {
  if (!KEY || !BASE) return null;                       // not configured: do nothing
  try {
    const res = await fetch(\`\${BASE}/api/crm/v1\${path}\`, {
      method: "POST",
      headers: { Authorization: \`Bearer \${KEY}\`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) { console.warn("[crm]", path, res.status, (await res.text()).slice(0, 200)); return null; }
    return (await res.json()).data;
  } catch (err) {
    console.warn("[crm]", path, err.message);
    return null;
  }
}

export const crm = {
  contact: (c) => call("/contacts/upsert", c),
  event:   (type, contact, properties = {}) => call("/events", { type, contact, properties }),
  order:   (o) => call("/orders", o),
  cart:    (c) => call("/carts", c),
  ticket:  (t) => call("/tickets", t),
};` },
  python: { file: "crm.py", lang: "Python", text: `# crm.py  -  paste this file into your project. Needs: pip install requests
# Every function is safe to call anywhere: it never raises and waits at most 4 seconds.
import os
import requests

def _call(path, body):
    key, base = os.getenv("CRM_API_KEY"), os.getenv("CRM_BASE_URL")
    if not key or not base:
        return None                                      # not configured: do nothing
    try:
        r = requests.post(
            f"{base}/api/crm/v1{path}", json=body, timeout=4,
            headers={"Authorization": f"Bearer {key}"},
        )
        if not r.ok:
            print("[crm]", path, r.status_code, r.text[:200])
            return None
        return r.json().get("data")
    except Exception as err:
        print("[crm]", path, err)
        return None

def contact(c):                    return _call("/contacts/upsert", c)
def event(type, contact, **props): return _call("/events", {"type": type, "contact": contact, "properties": props})
def order(o):                      return _call("/orders", o)
def cart(c):                       return _call("/carts", c)
def ticket(t):                     return _call("/tickets", t)` },
  php: { file: "crm.php", lang: "PHP", text: `<?php
// crm.php  -  paste this file into your project and require it. Needs the curl extension (on by default).
// Every function is safe to call anywhere: it never throws and waits at most 4 seconds.
function crm_call(string $path, array $body) {
    $key = getenv('CRM_API_KEY'); $base = getenv('CRM_BASE_URL');
    if (!$key || !$base) return null;                    // not configured: do nothing
    $ch = curl_init($base . '/api/crm/v1' . $path);
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4,
        CURLOPT_HTTPHEADER => ["Authorization: Bearer $key", 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($body),
    ]);
    $out = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($out === false || $code >= 300) { error_log("[crm] $path $code"); return null; }
    return json_decode($out, true)['data'] ?? null;
}
function crm_contact(array $c)                       { return crm_call('/contacts/upsert', $c); }
function crm_event(string $type, array $contact, array $props = []) { return crm_call('/events', ['type' => $type, 'contact' => $contact, 'properties' => (object)$props]); }
function crm_order(array $o)                         { return crm_call('/orders', $o); }
function crm_cart(array $c)                          { return crm_call('/carts', $c); }
function crm_ticket(array $t)                        { return crm_call('/tickets', $t); }` },
};

const USE = {
  node: {
    signup: `import { crm } from "./crm.js";

// Right after a customer signs up or verifies their email:
crm.contact({
  email: user.email,
  externalId: String(user.id),        // your own id for this person
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  source: "website",
});`,
    order: `import { crm } from "./crm.js";

// After an order is saved (and again whenever its status changes: paid, shipped, delivered, cancelled, refunded):
crm.order({
  externalId: String(order.id),       // same id every time = the order is updated, never duplicated
  status: "paid",                     // placed | paid | shipped | delivered | cancelled | refunded
  total: order.total,                 // plain number in the order currency (not paise or cents)
  currency: "INR",
  contact: { email: order.email, firstName: order.customerName },
  items: order.items.map((i) => ({ sku: i.sku, name: i.name, qty: i.qty, price: i.price })),
});`,
    cart: `import { crm } from "./crm.js";

// Whenever the cart changes. If no order follows, the CRM marks it abandoned and can email a reminder.
crm.cart({
  cartId: String(cart.id),
  contact: { email: user.email },
  items: cart.items.map((i) => ({ sku: i.sku, name: i.name, qty: i.qty, price: i.price })),
  total: cart.total,
  checkoutUrl: "https://yourshop.com/cart",   // optional: used in reminder emails
});`,
    form: `import { crm } from "./crm.js";

// Contact form: becomes a support ticket your team can answer, linked to the person.
crm.ticket({
  subject: "Website message: " + form.subject,
  description: form.message,
  contact: { email: form.email, firstName: form.name },
  priority: "normal",                 // low | normal | high | urgent
});

// Newsletter box: only send consent when the person really ticked or submitted the opt-in.
crm.contact({ email, source: "newsletter", tags: ["newsletter"], consent: { marketing: true } });`,
    example: `// server.js  -  a complete Express shop with the CRM wired in. Copy, run, and watch the CRM fill up.
import express from "express";
import { crm } from "./crm.js";

const app = express();
app.use(express.json());

app.post("/signup", async (req, res) => {
  const user = await saveUserInYourDatabase(req.body);       // your own code
  crm.contact({ email: user.email, externalId: String(user.id), firstName: user.name, source: "website" });
  res.status(201).json(user);                                 // not waiting for the CRM: it never slows you down
});

app.post("/checkout", async (req, res) => {
  const order = await saveOrderInYourDatabase(req.body);      // your own code
  crm.order({
    externalId: String(order.id), status: "paid", total: order.total, currency: "INR",
    contact: { email: order.email, firstName: order.name },
    items: order.items.map((i) => ({ sku: i.sku, name: i.name, qty: i.qty, price: i.price })),
  });
  res.status(201).json(order);
});

app.post("/contact", (req, res) => {
  crm.ticket({ subject: req.body.subject, description: req.body.message, contact: { email: req.body.email, firstName: req.body.name } });
  res.sendStatus(202);
});

app.listen(3000);`,
    event: `import { crm } from "./crm.js";

// Anything you want on the customer's timeline (or to start an automation):
crm.event("wishlist_added", { email: user.email }, { sku: "SHIRT-1", price: 2499 });` },
  python: {
    signup: `import crm

# Right after a customer signs up or verifies their email:
crm.contact({
    "email": user.email,
    "externalId": str(user.id),       # your own id for this person
    "firstName": user.first_name,
    "lastName": user.last_name,
    "source": "website",
})`,
    order: `import crm

# After an order is saved (and again whenever its status changes: paid, shipped, delivered, cancelled, refunded):
crm.order({
    "externalId": str(order.id),      # same id every time = the order is updated, never duplicated
    "status": "paid",                 # placed | paid | shipped | delivered | cancelled | refunded
    "total": float(order.total),      # plain number in the order currency
    "currency": "INR",
    "contact": {"email": order.email, "firstName": order.customer_name},
    "items": [{"sku": i.sku, "name": i.name, "qty": i.qty, "price": float(i.price)} for i in order.items],
})`,
    cart: `import crm

# Whenever the cart changes. If no order follows, the CRM marks it abandoned.
crm.cart({
    "cartId": str(cart.id),
    "contact": {"email": user.email},
    "items": [{"sku": i.sku, "name": i.name, "qty": i.qty, "price": float(i.price)} for i in cart.items],
    "total": float(cart.total),
})`,
    form: `import crm

# Contact form: becomes a support ticket your team can answer.
crm.ticket({
    "subject": "Website message: " + form["subject"],
    "description": form["message"],
    "contact": {"email": form["email"], "firstName": form["name"]},
    "priority": "normal",
})

# Newsletter box (only when the person opted in):
crm.contact({"email": email, "source": "newsletter", "tags": ["newsletter"], "consent": {"marketing": True}})`,
    example: `# app.py  -  a complete Flask shop with the CRM wired in. Needs: pip install flask requests
from flask import Flask, request, jsonify
import crm

app = Flask(__name__)

@app.post("/signup")
def signup():
    user = save_user_in_your_database(request.json)          # your own code
    crm.contact({"email": user["email"], "externalId": str(user["id"]), "firstName": user["name"], "source": "website"})
    return jsonify(user), 201

@app.post("/checkout")
def checkout():
    order = save_order_in_your_database(request.json)        # your own code
    crm.order({
        "externalId": str(order["id"]), "status": "paid", "total": order["total"], "currency": "INR",
        "contact": {"email": order["email"], "firstName": order["name"]},
        "items": [{"sku": i["sku"], "name": i["name"], "qty": i["qty"], "price": i["price"]} for i in order["items"]],
    })
    return jsonify(order), 201

@app.post("/contact")
def contact():
    f = request.json
    crm.ticket({"subject": f["subject"], "description": f["message"], "contact": {"email": f["email"], "firstName": f["name"]}})
    return "", 202`,
    event: `import crm

crm.event("wishlist_added", {"email": user.email}, sku="SHIRT-1", price=2499)` },
  php: {
    signup: `<?php require_once 'crm.php';

// Right after a customer signs up or verifies their email:
crm_contact([
    'email' => $user['email'],
    'externalId' => (string) $user['id'],   // your own id for this person
    'firstName' => $user['first_name'],
    'lastName' => $user['last_name'],
    'source' => 'website',
]);`,
    order: `<?php require_once 'crm.php';

// After an order is saved (and again whenever its status changes: paid, shipped, delivered, cancelled, refunded):
crm_order([
    'externalId' => (string) $order['id'],  // same id every time = the order is updated, never duplicated
    'status' => 'paid',                     // placed | paid | shipped | delivered | cancelled | refunded
    'total' => (float) $order['total'],     // plain number in the order currency
    'currency' => 'INR',
    'contact' => ['email' => $order['email'], 'firstName' => $order['customer_name']],
    'items' => array_map(fn($i) => ['sku' => $i['sku'], 'name' => $i['name'], 'qty' => (int) $i['qty'], 'price' => (float) $i['price']], $order['items']),
]);`,
    cart: `<?php require_once 'crm.php';

// Whenever the cart changes. If no order follows, the CRM marks it abandoned.
crm_cart([
    'cartId' => (string) $cart['id'],
    'contact' => ['email' => $user['email']],
    'items' => array_map(fn($i) => ['sku' => $i['sku'], 'name' => $i['name'], 'qty' => (int) $i['qty'], 'price' => (float) $i['price']], $cart['items']),
    'total' => (float) $cart['total'],
]);`,
    form: `<?php require_once 'crm.php';

// Contact form: becomes a support ticket your team can answer.
crm_ticket([
    'subject' => 'Website message: ' . $_POST['subject'],
    'description' => $_POST['message'],
    'contact' => ['email' => $_POST['email'], 'firstName' => $_POST['name']],
    'priority' => 'normal',
]);

// Newsletter box (only when the person opted in):
crm_contact(['email' => $email, 'source' => 'newsletter', 'tags' => ['newsletter'], 'consent' => ['marketing' => true]]);`,
    example: `<?php // checkout.php  -  call the CRM after your own code has saved the order.
require_once 'crm.php';

$order = save_order_in_your_database($_POST);                  // your own code

crm_order([
    'externalId' => (string) $order['id'], 'status' => 'paid', 'total' => (float) $order['total'], 'currency' => 'INR',
    'contact' => ['email' => $order['email'], 'firstName' => $order['name']],
    'items' => array_map(fn($i) => ['sku' => $i['sku'], 'name' => $i['name'], 'qty' => (int) $i['qty'], 'price' => (float) $i['price']], $order['items']),
]);

header('Location: /thank-you'); // the customer never waits on the CRM for more than 4 seconds`,
    event: `<?php require_once 'crm.php';

crm_event('wishlist_added', ['email' => $user['email']], ['sku' => 'SHIRT-1', 'price' => 2499]);` },
};

const TEST = (b) => `# 1. Is the CRM reachable? (no key needed)
curl ${b}/api/crm/v1/health

# 2. Does your key work? Shows your workspace and the scopes the key has.
curl ${b}/api/crm/v1/me -H "Authorization: Bearer $CRM_API_KEY"

# 3. Send a test contact. It should appear in Contacts within a second.
curl -X POST ${b}/api/crm/v1/contacts/upsert \\
  -H "Authorization: Bearer $CRM_API_KEY" -H "Content-Type: application/json" \\
  -d '{"email":"first.test@example.com","firstName":"First","lastName":"Test","source":"docs-test"}'`;

const WEBHOOK = `// Optional: get told when things happen in the CRM (a deal moves, a ticket is created ...).
// Add the URL under Settings > Webhooks, copy the signing secret, then:
import crypto from "node:crypto";
import express from "express";
const app = express();

app.post("/crm-webhook", express.raw({ type: "application/json" }), (req, res) => {
  const header = Object.fromEntries(req.header("X-Orla-Signature").split(",").map((p) => p.split("=")));
  const expected = crypto.createHmac("sha256", process.env.CRM_WEBHOOK_SECRET)
    .update(header.t + "." + req.body).digest("hex");
  const fresh = Math.abs(Date.now() / 1000 - Number(header.t)) < 300;
  if (!fresh || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(header.v1))) return res.sendStatus(400);

  const event = JSON.parse(req.body);          // { id, type, createdAt, data }
  console.log(event.type, event.data);
  res.sendStatus(200);                         // answer fast; the CRM retries anything that is not 2xx
});`;

const BROWSER = (b) => `<!-- Optional: track page views from the browser. Use a PUBLISHABLE key (orla_pub_...) only.
     Create one under Settings > API keys and list your website under "Allowed origins". -->
<script>
  fetch("${b}/api/crm/v1/events", {
    method: "POST",
    headers: { Authorization: "Bearer orla_pub_xxxxxxxx_xxxxxxxx", "Content-Type": "application/json" },
    body: JSON.stringify({ type: "page_view", contact: { email: "customer@example.com" }, properties: { path: location.pathname } }),
  });
</script>`;

const TROUBLE = [
  ["401 unauthorized", "The key is wrong, revoked or expired. Create a new one under Settings > API keys and paste it again (check for a stray space)."],
  ["403 forbidden", "The key is missing a scope for that call (an orders call needs orders:write), the server IP is not on the key's allowlist, or you used a secret key from a browser. Secret keys belong on your server only."],
  ["422 validation_failed", "A field is missing or wrong. The response lists each one. Contacts need an email or externalId, orders need externalId, total and a contact."],
  ["429 rate_limited", "Too many calls in a minute for this key (default 600). Slow down or raise the key's limit."],
  ["Nothing happens, no error", "The helper does nothing when CRM_API_KEY or CRM_BASE_URL is empty. Restart your server after changing the environment, and check its log for lines starting [crm]."],
  ["Sent, but not in the CRM", "Open Settings, Connect & docs, Recent API requests. If your call is listed, it arrived: check the status. If it is not, the base URL is wrong."],
];

/* ---------------------------------------------------------------- components */

function Code({ text, label, lang }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard.writeText(text).then(() => { setDone(true); toast.success("Copied"); setTimeout(() => setDone(false), 1600); }, () => toast.error("Copy failed. Select the text and copy it by hand."));
  return (
    <figure className="overflow-hidden rounded-lg border border-white/10 bg-[#0b0b0c]">
      <figcaption className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#F6F2EB]/55">{label}</span>
        <button onClick={copy} aria-label={`Copy ${label}`} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#F6F2EB]/80 transition-colors hover:bg-white/10 hover:text-[#F6F2EB]">
          {done ? <Check size={13} /> : <Copy size={13} />}{done ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre tabIndex={0} className="max-h-[440px] overflow-auto p-4 text-[12.5px] leading-relaxed text-[#F6F2EB]"><code className="!bg-transparent !p-0 !text-[#e6e6e6]">{highlight(text, lang)}</code></pre>
    </figure>
  );
}

function Step({ n, title, children, last }) {
  return (
    <section id={`step-${n}`} className="relative flex gap-4 scroll-mt-20 sm:gap-6" aria-labelledby={`step-${n}-h`}>
      <div className="flex flex-col items-center">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-editorial text-lg text-ivory">{n}</span>
        {!last && <span aria-hidden className="mt-1 w-px flex-1 bg-line" />}
      </div>
      <div className={`min-w-0 flex-1 ${last ? "" : "pb-10"}`}>
        <h2 id={`step-${n}-h`} className="font-editorial text-[26px] leading-tight">{title}</h2>
        <div className="mt-2 space-y-3 text-[13.5px] leading-relaxed text-ink-soft [&_b]:font-semibold [&_b]:text-ink [&_code]:rounded [&_code]:bg-stone/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-ink">{children}</div>
      </div>
    </section>
  );
}

const STEPS = ["Get a key", "Save it safely", "Add one file", "Send your data", "Check it works", "Go further"];
const LANG_ID = { node: "js", python: "py", php: "php" };
const LANGS = [{ key: "node", label: "Node.js" }, { key: "python", label: "Python" }, { key: "php", label: "PHP" }];
const TOPICS = [{ key: "signup", label: "Signup" }, { key: "order", label: "Order" }, { key: "cart", label: "Cart" }, { key: "form", label: "Forms" }, { key: "event", label: "Event" }, { key: "example", label: "Full example" }];

export default function DevGuide() {
  const [lang, setLang] = useState("node");
  const [topic, setTopic] = useState("order");
  const b = origin();
  const helper = HELPER[lang];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="More tools" title="Connect your website" sub="Six short steps. Copy each box, paste it into your project, and your customers, orders and messages start appearing here." actions={<Link to="/settings/developers" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-medium hover:border-ink/30">API reference and request log <ArrowRight size={14} /></Link>} />

      <nav aria-label="Steps" className="mb-8 flex flex-wrap gap-2">
        {STEPS.map((s, i) => <a key={s} href={`#step-${i + 1}`} className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-white px-3 text-xs font-medium text-ink-soft transition-colors hover:border-clay hover:text-ink"><span className="tnum text-clay">{i + 1}</span>{s}</a>)}
      </nav>

      <div className="mb-8 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
        <span className="text-[13px] font-medium">Your project uses</span>
        <Segmented label="Language" options={LANGS} value={lang} onChange={setLang} />
        <span className="text-xs text-ink-soft">Not listed? Any language that can send a web request works. The curl lines in step 5 show the exact request.</span>
      </div>

      <Step n={1} title="Get a key">
        <p>Open <Link className="font-medium text-clay underline underline-offset-2" to="/settings/keys">Settings, API keys</Link> and press <b>New key</b>.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Type: <b>Secret</b> (it stays on your server).</li>
          <li>Scopes for a shop: <code>contacts:upsert</code> <code>events:write</code> <code>orders:write</code> <code>carts:write</code> <code>tickets:write</code>. Give a key only what it needs.</li>
        </ul>
        <p>Copy the key straight away. It starts with <code>orla_live_</code> and is shown <b>only once</b>. If you lose it, make a new one.</p>
      </Step>

      <Step n={2} title="Save it safely">
        <p>Put the key and this CRM's address in your project's environment file. Never write the key into code, and never send it to a browser.</p>
        <Code label=".env" lang="env" text={ENV(b)} />
        <p>Restart your server so it picks the values up.</p>
      </Step>

      <Step n={3} title="Add one file">
        <p>Create <code>{helper.file}</code> in your project and paste this. It is the only thing you add. It has no dependencies, and if the CRM is ever down your site carries on as normal.</p>
        <Code label={`${helper.file}  ·  ${helper.lang}`} lang={LANG_ID[lang]} text={helper.text} />
      </Step>

      <Step n={4} title="Send your data">
        <p>Call these from the places where things already happen in your code. Pick what you want to send:</p>
        <Segmented label="What to send" options={TOPICS} value={topic} onChange={setTopic} />
        <Code label={`${TOPICS.find((t) => t.key === topic).label}  ·  ${helper.lang}`} lang={LANG_ID[lang]} text={USE[lang][topic]} />
        <p>People are matched by <b>email</b> (or your <code>externalId</code>), so sending the same person twice updates them rather than duplicating. The same goes for an order's <code>externalId</code>. Sending is safe to repeat.</p>
        <p>Have existing customers? Loop over them once with the signup call to import them.</p>
      </Step>

      <Step n={5} title="Check it works">
        <p>Run these three lines in a terminal (replace <code>$CRM_API_KEY</code> with your key, or set it first).</p>
        <Code label="terminal" lang="bash" text={TEST(b)} />
        <p>Then open <Link className="font-medium text-clay underline underline-offset-2" to="/contacts">Contacts</Link>: the test person is there. Every call, including refused ones, is listed under <Link className="font-medium text-clay underline underline-offset-2" to="/settings/developers">Recent API requests</Link>, and you can paste a key into <b>Test connection</b> on that page.</p>
        <details className="rounded-lg border border-line bg-white px-4 py-3 text-[13px]">
          <summary className="cursor-pointer font-medium text-ink">Something is wrong? Common fixes</summary>
          <dl className="mt-3 divide-y divide-line">
            {TROUBLE.map(([k, v]) => <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[170px_1fr] sm:gap-4"><dt className="font-mono text-[12px] font-medium text-ink">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </details>
      </Step>

      <Step n={6} title="Go further" last>
        <p><b>Listen for events.</b> Have the CRM call your server when something happens.</p>
        <Code label="webhook receiver  ·  Node.js" lang="js" text={WEBHOOK} />
        <p><b>Track the browser.</b> Page views and sign-ins from your website, with a publishable key that is safe to expose.</p>
        <Code label="html" lang="html" text={BROWSER(b)} />
        <p><b>Need guaranteed delivery?</b> The helper above gives up after one try. For retries, a circuit breaker and a queue, use the <code>orla-crm-sdk</code> package (<code>ResilientCRM</code>). The full list of calls and fields is under <Link className="font-medium text-clay underline underline-offset-2" to="/settings/developers">API reference</Link>.</p>
      </Step>
    </div>
  );
}
