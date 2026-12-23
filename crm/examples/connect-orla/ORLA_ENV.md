# Environment for Orla

Add these two lines to Orla's `server/.env` (and to the host's environment settings in production).
The CRM key is a secret: never commit it, never expose it to Orla's browser client.

```env
# ORLA CRM connection (leave CRM_API_KEY empty to switch the integration off)
CRM_API_KEY=orla_live_xxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CRM_BASE_URL=http://localhost:5100
```

| Variable | Required | What it does |
| --- | --- | --- |
| `CRM_API_KEY` | yes | Secret key from the CRM: **Settings → Developers → New key**. Give it only the scopes below. Empty means the integration is off and every hook does nothing. |
| `CRM_BASE_URL` | yes | Where the CRM API lives, with no trailing path (`https://crm.example.com` in production). |

Scopes to tick when you create the key: `contacts:write`, `events:write`, `orders:write`, `carts:write`, `tickets:write`.

Optional, only for the one-off history import (`backfill-orla.js`), set in the shell and **not** in `.env`:

| Variable | What it does |
| --- | --- |
| `ORLA_MONGODB_URI` | Orla's MongoDB connection string. Use a database user that only has the `read` role. The script never writes to it. |
| `CRM_API_KEY`, `CRM_BASE_URL` | The same two as above. |

Check the connection: in the CRM open **Settings → Developers → Test connection**, paste the key, and you should see its scopes.
