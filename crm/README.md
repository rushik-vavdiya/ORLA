# ORLA CRM

A standalone, API-first, multi-tenant CRM. It has its own server, database, web app and ports, and talks to your store (Orla or any other project) only through a public HTTP API and signed webhooks. Nothing in this folder imports from, or writes to, the Orla store.

```
crm/
  server/                    Node 24, Express 5, Mongoose 9, Socket.io, zod         (API on :5100)
  client/                    Vite, React 19, Tailwind 4, Redux Toolkit, react-router 7  (web app on :5200)
  packages/orla-crm-sdk/     zero-dependency SDK for Node and browsers, with TypeScript types
  examples/connect-orla/     copy-ready files that connect the Orla store (nothing here edits Orla)
  examples/connect-any-express/   a tiny shop wired to the CRM, with a live end-to-end proof
  docs/                      API reference, webhooks, connection guide, proofs
```

## Run it

Requirements: Node 20 or newer (built and tested on Node 24). No database to install: with `MONGO_URI` empty, an embedded MongoDB starts and keeps its data in `server/.data/mongo`.

```powershell
cd crm
copy .env.example .env          # then set JWT_SECRET and SECRETS_KEY to long random values
npm run install:all
npm run seed                    # 200 contacts, 40 deals, orders, tickets, automations (optional)
npm run dev                     # API on :5100 and web app on :5200, together
```

Open http://localhost:5200. After seeding, sign in with `demo@orla.test` / `orla-demo-1234` (change with `SEED_PASSWORD`), or register your own workspace. `npm run seed -- --reset` wipes and rebuilds the demo workspace.

Other commands: `npm test` (server, SDK and connector tests), `npm run build` (production web build), `npm run proof` (live end-to-end proof against a running CRM).

In production set `MONGO_URI`, `NODE_ENV=production`, strong secrets, `CRM_CLIENT_URL` and `CRM_PUBLIC_URL` to your real URLs, `TRUST_PROXY=true` behind a proxy, and serve `client/dist` from the same origin as `/api` (a reverse proxy with `/api`, `/socket.io`, `/e` and `/sdk` going to the server).

## Connect a new project in 5 steps

1. In the CRM open **Settings, API keys**, create a **secret** key and tick only the scopes you need (for a shop: `contacts:upsert`, `events:write`, `orders:write`, `carts:write`, `tickets:write`). Copy it; it is shown once.
2. Put it in your server's environment: `CRM_API_KEY=orla_live_...` and `CRM_BASE_URL=https://your-crm-host`. Never put a secret key in browser code (use a publishable `orla_pub_` key there).
3. Install the SDK: `npm i orla-crm-sdk` (this repo: `npm i ./packages/orla-crm-sdk`). Wrap it with `ResilientCRM` from `orla-crm-sdk/resilient` so the CRM can never slow down or break your site (timeouts, retries, circuit breaker).
4. Send a contact, an order and an event. The in-app guide (**Connect a project** in the sidebar) has copy-and-paste code for Node.js, Python and PHP; reference in [docs/CONNECT.md](docs/CONNECT.md).
5. Paste the key into **Test connection**, then watch the requests appear under *Recent API requests* and the contact appear live in **Contacts**. Add a webhook endpoint if you want events pushed back to you.

To connect the Orla store itself, follow `examples/connect-orla/HOOKS.md`.

## What is in it

Contacts and companies (merge, tags, custom fields, owners, sources, lifecycle, lead score, GDPR consent, CSV import with column mapping, CSV export, bulk actions, saved views, search), a 360 degree profile with one timeline, pipelines and deals (board, table, forecast, stage-duration analytics, rotting alerts), tasks and calls (today view, calendar, recurring), email (SMTP, templates, open and click tracking, threads, campaigns, one-click unsubscribe), segments (nested and/or rules), an automation engine (triggers, delays, conditions, actions, run logs, retries), support tickets (SLA clocks, assignment, canned replies, internal notes), e-commerce intelligence (RFM, repeat rate, cart recovery, product affinity, cohorts), reports with CSV and PDF export, team roles with an audit log, live updates and presence over Socket.io, an optional AI layer (OpenAI, Anthropic or Gemini; hidden unless configured and switched on), and the Integration API with API keys, webhooks and developer docs.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `CRM_PORT` | `5100` | API port |
| `CRM_CLIENT_PORT` | `5200` | Vite dev server port |
| `CRM_CLIENT_URL` | `http://localhost:5200` | Origin allowed to use the cookie API (CORS and CSRF check) and base of invite links |
| `CRM_PUBLIC_URL` | `http://localhost:5100` | Public base URL of the server, used in tracking pixels, click and unsubscribe links |
| `MONGO_URI` | empty | Empty starts the embedded dev database; set a real URI in production |
| `MONGO_DATA_DIR` | `.data/mongo` | Where the embedded database keeps its files |
| `MONGO_DB_NAME` | `orla_crm` | Database name |
| `JWT_SECRET` | `change-me` | Signs session tokens. Must be long and random in production |
| `SECRETS_KEY` | `change-me-too` | Encrypts stored secrets (SMTP password, webhook secrets) |
| `NODE_ENV` | `development` | `production` turns on secure cookies and SSRF blocking of private targets |
| `TRUST_PROXY` | `false` | Set `true` behind a proxy so IP allowlists see the real client IP |
| `ALLOW_PRIVATE_TARGETS` | auto | Allow webhooks and automations to call private addresses (off in production) |
| `LOG_LEVEL` | `info` | pino log level |
| `AI_PROVIDER` | `none` | `openai`, `anthropic`, `gemini` or `none` (hides all AI features) |
| `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`, `AI_TIMEOUT_MS` | | AI vendor settings (model and URL optional) |
| `SEED_PASSWORD` | `orla-demo-1234` | Password for the demo users created by `npm run seed` |

## API in one page

Full reference: [docs/API.md](docs/API.md). Webhooks: [docs/WEBHOOKS.md](docs/WEBHOOKS.md).

Integration API, key auth (`Authorization: Bearer <key>`), base `/api/crm/v1`:

`GET /health` (no key) · `GET /me` · `POST /contacts/upsert` · `GET /contacts` · `GET /contacts/:id` · `PATCH /contacts/:id` · `DELETE /contacts/:id` · `POST /events` · `POST /orders` · `POST /carts` · `POST /deals` · `POST /tickets` · `POST /tags` · `POST /emails/inbound` · `GET|POST|DELETE /webhooks`

Web app API (session cookie, same-origin), base `/api/crm`: `auth`, `keys`, `contacts` (+ `import`, `export`, `bulk`, `merge`, `timeline`, `notes`), `companies`, `deals` (+ `pipelines`, `board`, `forecast`, `analytics/stages`, `rotting`), `activities`, `segments`, `emails`, `campaigns`, `webhooks`, `automations`, `tickets`, `orders`, `ecommerce`, `reports`, `notifications`, `search`, `ai`, `views`, `custom-fields`, `tags`, `team`, `workspace`, `developers`.

## Security notes

API keys are stored as SHA-256 hashes and compared in constant time; secret keys are refused when a browser `Origin` header is present; publishable keys only work from their allowed origins; keys can carry scopes, IP allowlists, expiry and a per-key rate limit, and can be rotated with a grace period or revoked. Every record is scoped to a tenant by a server-side plugin, never by a client-supplied id. Webhooks are signed with HMAC-SHA256 plus a timestamp, calls to private addresses are blocked in production, and untrusted email HTML is shown only inside a sandboxed iframe.

## Honest limits

- No database transactions (the embedded dev database is a single node). Multi-step writes are ordered and safe to re-run.
- Per-key rate limits, presence and the SDK retry queue live in process memory: one server instance only. Use Redis (not included) to scale out.
- Email: sending, open and click tracking and an inbound webhook work. There is no IMAP polling and no bounce handling.
- Automations are linear (steps, delays, condition gates). There is no branching.
- Invite emails are not sent; the invite link is shown to the person inviting. Password reset by email is not built.
- SLA clocks run 24/7 (no business hours).
- Custom field definitions describe fields in the UI but are not enforced on writes.
- Live socket authentication is checked when connecting; removing a user disconnects their sockets.
- AI adapters are tested against a fake vendor, not against the real OpenAI, Anthropic or Gemini services.
- The monthly recurring-task rule uses JavaScript date overflow (a task on the 31st recurs on the 1st or 3rd in short months).
