// The only CRM-specific file in your app. Everything else just calls these one-liners.
import { ResilientCRM } from "orla-crm-sdk/resilient";

export const crm = new ResilientCRM({
  apiKey: process.env.CRM_API_KEY,
  baseUrl: process.env.CRM_BASE_URL ?? "http://localhost:5100",
  timeoutMs: 4000,                                   // never hold a customer's request on the CRM
  breaker: { failureThreshold: 5, resetMs: 30_000 }, // 5 failures in a row: stop calling for 30 s, then probe
  queue: { max: 500, maxAttempts: 6 },               // retry with backoff; same Idempotency-Key every time
  onError: (err, info) => console.warn(`[crm] ${info.name} ${info.dropped ? "dropped" : "failed"} after ${info.attempts} attempt(s): ${err.message}`),
});

// Flush what is queued before the process exits.
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, async () => { await crm.flush(5000); process.exit(0); });
