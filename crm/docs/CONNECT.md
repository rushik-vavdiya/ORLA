# Connect a project to ORLA CRM

## 1. Get a key

**Settings, API keys, New key.** Pick the narrowest scopes that work:

| Scope | Allows |
| --- | --- |
| `contacts:read` `contacts:write` `contacts:upsert` `contacts:delete` | read, edit, create-or-update, delete contacts |
| `events:write` | `POST /events` |
| `orders:write` `carts:write` | `POST /orders`, `POST /carts` |
| `deals:read` `deals:write` | deals |
| `tickets:read` `tickets:write` | tickets |
| `tags:write` | `POST /tags` |
| `emails:write` | `POST /emails/inbound` (feed inbound mail) |
| `webhooks:manage` | manage webhook endpoints by API |
| `*` or `contacts:*` | everything, or everything for one resource |

Optional limits: IP allowlist (single IPs or CIDR), expiry date, per-minute rate limit (default 600). **Publishable keys** (`orla_pub_...`) can only hold `events:write` and `contacts:upsert`, must list their allowed origins, and are checked against the browser `Origin`. **Secret keys** (`orla_live_...`) are refused if a request carries an `Origin` header, so they cannot be used from a web page even if leaked into one.

Rotate with a grace period (the old key keeps working for the time you choose) or revoke at once. A revoked, expired or unknown key always gets the same `401`, so keys cannot be probed.

## 2. Send data

All calls: `Authorization: Bearer <key>`, JSON bodies, base `https://your-crm/api/crm/v1`. `POST /events`, `/deals` and `/tickets` accept an `Idempotency-Key` header (scoped to your key): repeating a request with the same key returns the first result (`"replayed": true`, header `Idempotent-Replayed: true`) instead of writing twice. Send one whenever you might retry. Contacts and orders are naturally idempotent: they are matched by email or externalId, so a retry just updates the same record.

```bash
# Contact (matched by email or externalId; sent fields overwrite, omitted fields are untouched)
curl -X POST $BASE/contacts/upsert -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"email":"asha@example.com","firstName":"Asha","tags":["newsletter"],"consent":{"marketing":true}}'

# Event on the contact's timeline (can trigger automations)
curl -X POST $BASE/events -H "Authorization: Bearer $KEY" -H "Idempotency-Key: evt-9f21c0aa" -H "Content-Type: application/json" \
  -d '{"type":"wishlist_added","contact":{"email":"asha@example.com"},"properties":{"sku":"SHIRT-1"}}'

# Order (idempotent by externalId; later calls update status, so send each change)
curl -X POST $BASE/orders -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"externalId":"1001","status":"paid","total":2499,"contact":{"email":"asha@example.com"},
       "items":[{"sku":"SHIRT-1","name":"Linen shirt","qty":1,"price":2499}]}'
```

Order statuses: `placed`, `paid`, `shipped`, `delivered`, `cancelled`, `refunded`. Revenue and lifetime value are the order total minus refunds; cancelled orders count for nothing. A contact is promoted to `customer` when an order counts.

Carts: `POST /carts` with the same contact, `items` and an optional `checkoutUrl`. A cart that is not followed by an order within the workspace's abandonment window (default 60 minutes) becomes abandoned and fires `cart.abandoned`; a later order marks it recovered.

Tickets: `POST /tickets` with `subject`, `contact`, optional `description`, `priority` (`low`, `normal`, `high`, `urgent`). SLA timers start automatically.

## 3. From code

```js
import { ResilientCRM } from "orla-crm-sdk/resilient";
const crm = new ResilientCRM({ apiKey: process.env.CRM_API_KEY, baseUrl: process.env.CRM_BASE_URL });
crm.upsertContact({ email: "asha@example.com", firstName: "Asha" });   // returns immediately, never throws
crm.upsertOrder({ externalId: "1001", status: "paid", total: 2499, contact: { email: "asha@example.com" }, items: [...] });
```

`ResilientCRM` keeps your site fast and safe: 4 second timeout, bounded retry queue with backoff, one stable Idempotency-Key per job across retries, a circuit breaker (5 failures in a row pause calls for 30 seconds), and 4xx answers are dropped (retrying a bad request never helps). Use `crm.stats()` in a health route and `await crm.flush()` on shutdown. Its queue is in memory: a crash loses queued items. For must-not-lose data, write to your own outbox table and replay it.

A complete runnable shop is in `examples/connect-any-express` (`npm run proof` shows a contact, an order and an event arriving live). The Orla store has its own kit in `examples/connect-orla`.

## 4. Errors

Every error is `{ "error": { "code", "message", "details", "requestId" } }`. Quote `requestId` when asking for help.

| Status | Code | Meaning |
| --- | --- | --- |
| 401 | `unauthorized` | missing, wrong, revoked or expired key |
| 403 | `forbidden` | key lacks the scope, IP not allowed, origin not allowed, or secret key used from a browser |
| 404 | `not_found` | unknown route or id |
| 422 | `validation_failed` | `details` lists each bad field |
| 429 | `rate_limited` | over the key's per-minute limit; back off |
