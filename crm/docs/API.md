# Integration API reference

Base: `/api/crm/v1`. Auth: `Authorization: Bearer <key>` (except `/health`). Bodies are JSON and strict: unknown fields are rejected with `422`. Lists are cursor paged (`limit`, `cursor`, response has `nextCursor`). See [CONNECT.md](CONNECT.md) for keys, scopes, idempotency and errors.

| Method and path | Scope | Notes |
| --- | --- | --- |
| `GET /health` | none | `{ok, db}`; `503` when the database is down |
| `GET /me` | any | workspace name, key prefix, kind, environment, scopes |
| `POST /contacts/upsert` | `contacts:upsert` or `contacts:write` | needs `email` or `externalId`; returns the contact, `201` when created |
| `GET /contacts` | `contacts:read` | filters: `q`, `email`, `externalId`, `lifecycleStage`, `tag`, `source`, `ownerId`, `createdAfter`, `createdBefore`, `updatedAfter`; `fields=email,firstName` limits the response |
| `GET /contacts/:id` | `contacts:read` | |
| `PATCH /contacts/:id` | `contacts:write` | partial update |
| `DELETE /contacts/:id` | `contacts:delete` | |
| `POST /tags` | `tags:write` | `{contact:{email|externalId}, tags:[...]}` |
| `POST /events` | `events:write` | `{type, contact, properties?, occurredAt?}`; `type` matches `[A-Za-z0-9_.:-]{1,64}`; properties up to 10 KB, no `$` or `.` in keys |
| `POST /orders` | `orders:write` | `{externalId, contact, status, total, currency?, subtotal?, discount?, shipping?, tax?, refundedAmount?, items[], placedAt?, number?, source?}` |
| `POST /carts` | `carts:write` | `{cartId?, contact, items[], total?, currency?, checkoutUrl?}` |
| `POST /deals` | `deals:write` | `{title, value?, contact | contactId, pipelineId?, stageId?, expectedCloseDate?}`; defaults to the first stage of the default pipeline |
| `POST /tickets` | `tickets:write` | `{subject, contact, description?, priority?, tags?, channel?, externalId?}` |
| `POST /emails/inbound` | `emails:write` | `{from, subject?, text?, html?, messageId?, inReplyTo?}` records a received email (a `[#12]` in the subject threads it onto ticket 12) |
| `GET POST DELETE /webhooks` | `webhooks:manage` | see [WEBHOOKS.md](WEBHOOKS.md) |

Contact fields: `email`, `externalId`, `firstName`, `lastName`, `phone`, `city`, `country`, `companyId`, `ownerId`, `source`, `lifecycleStage` (`subscriber` `lead` `mql` `sql` `customer` `churned`), `leadScore` (0 to 100), `tags[]`, `customFields{}`, `consent{marketing}`, `unsubscribed`.

Consent is never inferred: `consent.marketing` is only true when you send true. Campaigns skip contacts without it.

Item shape for orders and carts: `{ sku?, productId?, name, category?, qty (default 1), price (default 0) }`. Money is a plain number in the order currency (not minor units).

Rate limit: per key, default 600 requests a minute (`429` with code `rate_limited`). Request log: **Settings, Connect and docs** lists the last calls, including refused ones.

# Web app API (`/api/crm`)

Used by the web app with an httpOnly session cookie (`orla_crm_session`) or `Authorization: Bearer <jwt>`. Writes made with the cookie must come from `CRM_CLIENT_URL`. Roles: `owner`, `admin`, `manager`, `agent` (own and unassigned records), `viewer` (read only). The same JSON error format applies.
