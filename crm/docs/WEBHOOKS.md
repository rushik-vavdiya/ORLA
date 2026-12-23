# Webhooks

The CRM pushes events to your server as signed HTTPS POSTs. Create endpoints in **Settings, Webhooks** (or `POST /api/crm/v1/webhooks` with a key that has `webhooks:manage`). The signing secret (`whsec_...`) is shown once, on creation or rotation.

## Request

```
POST https://your.server/crm-webhook
Content-Type: application/json
User-Agent: OrlaCRM-Webhooks/1
X-Orla-Signature: t=1766469600,v1=5b1c...e90a
X-Orla-Timestamp: 1766469600
X-Orla-Event: order.placed
X-Orla-Delivery: 6b2b61e85c2b00631443d7aa

{ "id": "evt_8f1c...", "type": "order.placed", "createdAt": "2026-12-23T06:00:00.000Z", "data": { ... } }
```

`data` carries the record as the API presents it (ids, not internal fields). `id` is stable across retries and resends, so de-duplicate on it.

## Verify the signature

`v1` is the hex HMAC-SHA256 of the string `"<t>.<raw request body>"` keyed with your secret. Always verify against the raw bytes, not re-serialised JSON, and reject timestamps older than 5 minutes.

```js
import { verifyWebhook } from "orla-crm-sdk/webhooks";   // throws WebhookVerificationError on any problem
app.post("/crm-webhook", express.raw({ type: "application/json" }), (req, res) => {
  const event = verifyWebhook(req.body, req.header("X-Orla-Signature"), process.env.CRM_WEBHOOK_SECRET);
  // handle event.type / event.data, then answer quickly
  res.sendStatus(200);
});
```

Without the SDK (Python):

```python
import hmac, hashlib, time
def verify(raw: bytes, header: str, secret: str, tolerance=300):
    parts = dict(p.split("=", 1) for p in header.split(","))
    if abs(time.time() - int(parts["t"])) > tolerance: raise ValueError("stale")
    expected = hmac.new(secret.encode(), f'{parts["t"]}.'.encode() + raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, parts["v1"]): raise ValueError("bad signature")
```

## Delivery and retries

Answer with any `2xx` within 10 seconds. Anything else (or a timeout) is retried with exponential backoff, up to 8 attempts, then marked `dead`. An endpoint that accumulates 20 dead deliveries in a row is switched off automatically (the Settings page shows it as Disabled; fix it and re-enable). Every attempt, response status and body excerpt is in **Settings, Webhooks, Delivery log**, where **Resend** queues a fresh delivery of the same event. **Test** sends a `ping`.

Requests to private, loopback and link-local addresses are refused when `NODE_ENV=production` (SSRF protection).

## Events

`contact.created` `contact.updated` `contact.deleted` `contact.tag_added` `contact.unsubscribed` `contact.merged` · `deal.created` `deal.updated` `deal.stage_changed` `deal.deleted` `deal.rotting` · `event.received` `task.completed` · `email.sent` `email.opened` `email.clicked` `email.received` `campaign.sent` · `order.placed` `order.updated` `cart.abandoned` `cart.recovered` · `ticket.created` `ticket.updated` `ticket.sla_breached` · `automation.run_completed` · `ping`

Subscribe to `*` to receive all of them.
