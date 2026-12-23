/**
 * ORLA CRM SDK. Zero dependencies, uses the global fetch (Node 18+, browsers).
 * Retries network errors, 429 and 5xx with exponential backoff and jitter. Write calls carry an
 * Idempotency-Key that stays the same across retries, so a retry can never double-write.
 */

export class OrlaError extends Error {
  constructor(message, { status, code, details, requestId } = {}) {
    super(message);
    this.name = "OrlaError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

const uuid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanQuery = (q = {}) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null) p.set(k, Array.isArray(v) ? v.join(",") : v instanceof Date ? v.toISOString() : String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export class OrlaCRM {
  /**
   * @param {{apiKey:string, baseUrl?:string, timeoutMs?:number, maxRetries?:number, fetch?:typeof fetch}} opts
   */
  constructor({ apiKey, baseUrl = "http://localhost:5100", timeoutMs = 10_000, maxRetries = 2, fetch: f } = {}) {
    if (!apiKey) throw new Error("OrlaCRM: apiKey is required");
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this._fetch = f ?? globalThis.fetch?.bind(globalThis);
    if (!this._fetch) throw new Error("OrlaCRM: no fetch available, pass opts.fetch");

    this.contacts = {
      upsert: (data, o) => this._write("POST", "/contacts/upsert", data, o),
      get: (id) => this._request("GET", `/contacts/${encodeURIComponent(id)}`),
      update: (id, patch, o) => this._write("PATCH", `/contacts/${encodeURIComponent(id)}`, patch, o),
      delete: (id) => this._request("DELETE", `/contacts/${encodeURIComponent(id)}`),
      list: (query) => this._request("GET", `/contacts${cleanQuery(query)}`),
      /** Async iterator over every page. */
      listAll: (query = {}) => this._iterate("/contacts", query),
    };
    this.events = { track: (event, o) => this._write("POST", "/events", event, o) };
    this.deals = { create: (deal, o) => this._write("POST", "/deals", deal, o) };
    this.orders = { upsert: (order, o) => this._write("POST", "/orders", order, o) };
    this.carts = { upsert: (cart, o) => this._write("POST", "/carts", cart, o) };
    this.tickets = { create: (ticket, o) => this._write("POST", "/tickets", ticket, o) };
    this.tags = { add: (contact, tags, o) => this._write("POST", "/tags", { contact, tags }, o) };
  }

  /** Verifies the key and returns the tenant and scopes. */
  me() { return this._request("GET", "/me"); }
  health() { return this._request("GET", "/health", undefined, { auth: false }); }

  async *_iterate(path, query) {
    let cursor;
    do {
      const page = await this._request("GET", `${path}${cleanQuery({ ...query, cursor })}`);
      yield* page.data;
      cursor = page.nextCursor;
    } while (cursor);
  }

  _write(method, path, body, { idempotencyKey } = {}) {
    return this._request(method, path, body, { idempotencyKey: idempotencyKey ?? uuid() });
  }

  async _request(method, path, body, { idempotencyKey, auth = true } = {}) {
    const headers = { Accept: "application/json" };
    if (auth) headers.Authorization = `Bearer ${this.apiKey}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

    let lastErr;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), this.timeoutMs);
      try {
        const res = await this._fetch(`${this.baseUrl}/api/crm/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
        clearTimeout(timer);
        if (res.status === 204) return null;
        const json = await res.json().catch(() => null);
        if (res.ok) return json;
        const e = json?.error ?? {};
        lastErr = new OrlaError(e.message ?? `HTTP ${res.status}`, { status: res.status, code: e.code, details: e.details, requestId: e.requestId });
        if (!(res.status === 429 || res.status >= 500) || attempt === this.maxRetries) throw lastErr;
        await sleep(this._delay(attempt, res.headers.get("retry-after")));
      } catch (err) {
        clearTimeout(timer);
        if (err instanceof OrlaError) { if (err === lastErr && (err.status === 429 || err.status >= 500) && attempt < this.maxRetries) continue; throw err; }
        lastErr = new OrlaError(err.name === "AbortError" ? `Request timed out after ${this.timeoutMs}ms` : `Network error: ${err.message}`, { code: err.name === "AbortError" ? "timeout" : "network_error" });
        if (attempt === this.maxRetries) throw lastErr;
        await sleep(this._delay(attempt));
      }
    }
    throw lastErr;
  }

  _delay(attempt, retryAfter) {
    const ra = Number(retryAfter);
    if (Number.isFinite(ra) && ra > 0) return Math.min(ra * 1000, 30_000);
    return Math.min(250 * 2 ** attempt, 8000) * (0.5 + Math.random() * 0.5);
  }
}

export default OrlaCRM;
