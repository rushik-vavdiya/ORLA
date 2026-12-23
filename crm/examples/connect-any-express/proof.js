/**
 * Proof that a contact, an order and an event reach the CRM live.
 * It signs up a throwaway workspace on a running CRM, creates an API key, starts this example shop with
 * that key, listens on the CRM's real-time socket like the web app does, then drives the shop.
 *   CRM_BASE_URL=http://localhost:5100 npm run proof
 */
import { io } from "socket.io-client";

const base = process.env.CRM_BASE_URL ?? "http://localhost:5100";
const origin = process.env.CRM_CLIENT_URL ?? "http://localhost:5200";
const tag = Date.now().toString(36);
const step = (m) => console.log(`\n> ${m}`);
const fail = (m) => { console.error(`FAILED: ${m}`); process.exit(1); };
const api = async (method, path, body, headers = {}) => { const r = await fetch(`${base}/api/crm${path}`, { method, headers: { "Content-Type": "application/json", Origin: origin, ...headers }, body: body && JSON.stringify(body) }); return { r, j: await r.json().catch(() => ({})) }; };

step("Create a throwaway workspace and a connection key");
const reg = await api("POST", "/auth/register", { workspace: `Proof ${tag}`, name: "Proof Owner", email: `proof-${tag}@example.test`, password: "proof-password-1" });
if (reg.r.status !== 201) fail(`register ${reg.r.status}`);
const cookie = reg.r.headers.get("set-cookie").split(";")[0];
const key = await api("POST", "/keys", { name: "express example", scopes: ["contacts:write", "events:write", "orders:write", "carts:write", "tickets:write", "contacts:read"] }, { Cookie: cookie });
process.env.CRM_API_KEY = key.j.key; process.env.CRM_BASE_URL = base;
console.log(`  key ${key.j.data.prefix}... (${key.j.data.scopes.length} scopes)`);

step("Open the CRM's live socket as the web app would");
const seen = [];
const socket = io(base, { auth: {}, extraHeaders: { cookie }, transports: ["websocket"], reconnection: false });
socket.on("event", (e) => seen.push(e));
await new Promise((res, rej) => { socket.on("ready", res); socket.on("connect_error", (e) => rej(new Error(e.message))); }).catch((e) => fail(`socket: ${e.message}`));
console.log("  connected");

step("Start the example shop and drive it");
const { app } = await import("./app.js");
const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
const shop = `http://127.0.0.1:${server.address().port}`;
const email = `buyer-${tag}@example.test`;
const post = (p, b) => fetch(shop + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
console.log("  POST /signup   ", (await post("/signup", { email, name: "Ada Buyer", city: "Pune", plan: "pro", marketing: true })).status);
console.log("  POST /cart     ", (await post("/cart", { cartId: `c-${tag}`, email, items: [{ sku: "A1", name: "Linen shirt", price: 3200, qty: 1 }], checkoutUrl: "https://shop.example/cart" })).status);
console.log("  POST /checkout ", (await post("/checkout", { orderId: `o-${tag}`, email, items: [{ sku: "A1", name: "Linen shirt", price: 3200, qty: 1 }] })).status);
console.log("  POST /contact  ", (await post("/contact", { email, name: "Ada", subject: "Sizing question", message: "Does it run small?" })).status);

step("Wait for the CRM to announce them");
const { crm } = await import("./crm.js");
await crm.flush(8000);
const need = ["contact.created", "event.received", "order.placed", "ticket.created"];
const end = Date.now() + 8000;
while (Date.now() < end && !need.every((n) => seen.some((e) => e.name === n))) await new Promise((r) => setTimeout(r, 100));
for (const n of need) console.log(`  ${seen.some((e) => e.name === n) ? "live" : "MISSING"}  ${n}`);
if (!need.every((n) => seen.some((e) => e.name === n))) fail("not every event arrived live");

step("Check the stored records through the CRM API");
const contact = (await api("GET", `/contacts?email=${encodeURIComponent(email)}`, undefined, { Cookie: cookie })).j.data?.[0];
const orders = (await api("GET", "/orders", undefined, { Cookie: cookie })).j.data;
const tl = (await api("GET", `/contacts/${contact?.id}/timeline`, undefined, { Cookie: cookie })).j.data ?? [];
console.log(`  contact ${contact?.email}  lifetime value ${contact?.lifetimeValue}  orders ${contact?.orderCount}  stage ${contact?.lifecycleStage}`);
console.log(`  timeline: ${tl.map((t) => t.title).slice(0, 5).join(" | ")}`);
if (!contact || contact.lifetimeValue !== 3200 || orders.length !== 1 || !tl.some((t) => /signup/i.test(JSON.stringify(t)))) fail("stored data does not match what the shop sent");

console.log("\nPROOF OK: contact, order, event and ticket arrived live and are stored.");
socket.close(); server.close(); crm.close();
process.exit(0);
