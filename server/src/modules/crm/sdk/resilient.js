/**
 * ResilientCRM: the way to call the CRM from a production backend. It never throws into your request
 * handlers and never makes a customer wait on the CRM. Each call is fire-and-forget with:
 *  - a short timeout per attempt,
 *  - a circuit breaker: after N consecutive failures the CRM is not called at all until a probe works,
 *  - a bounded retry queue with exponential backoff, and one Idempotency-Key per job, reused on every
 *    retry, so a retry can never create a duplicate.
 * The queue lives in memory: jobs are lost if the process restarts. For stronger guarantees, run your
 * own durable outbox and call this from it.
 */
import { OrlaCRM } from "./index.js";

const RETRIABLE = (e) => !e?.status || e.status === 408 || e.status === 429 || e.status >= 500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const uuid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export class ResilientCRM {
  /**
   * @param {object} o  SDK options (apiKey, baseUrl, fetch ...) plus:
   * @param {number} [o.timeoutMs=4000]
   * @param {{failureThreshold?:number, resetMs?:number}} [o.breaker]
   * @param {{max?:number, maxAttempts?:number, baseDelayMs?:number, maxDelayMs?:number}} [o.queue]
   * @param {(err:Error, info:{name:string, attempts:number, dropped:boolean}) => void} [o.onError]
   */
  constructor({ breaker = {}, queue = {}, onError, timeoutMs = 4000, ...sdk } = {}) {
    this.client = new OrlaCRM({ ...sdk, timeoutMs, maxRetries: 0 }); // retries are the queue's job, not the request's
    this.threshold = breaker.failureThreshold ?? 5;
    this.resetMs = breaker.resetMs ?? 30_000;
    this.max = queue.max ?? 500;
    this.maxAttempts = queue.maxAttempts ?? 6;
    this.baseDelay = queue.baseDelayMs ?? 2000;
    this.maxDelay = queue.maxDelayMs ?? 300_000;
    this.onError = onError ?? (() => {});
    this.state = "closed";
    this.failures = 0;
    this.openedAt = 0;
    this.queue = [];
    this.timer = null;
    this.inflight = 0;
    this.stats_ = { sent: 0, retried: 0, dropped: 0 };
  }

  stats() { return { state: this.state, queued: this.queue.length, inflight: this.inflight, ...this.stats_ }; }

  /** Queue a call. `fn(client, idempotencyKey)` must return the SDK promise. Returns immediately. */
  send(name, fn, { idempotencyKey } = {}) {
    const job = { name, fn, key: idempotencyKey ?? uuid(), attempts: 0, due: 0 };
    if (this.state === "open" && Date.now() - this.openedAt < this.resetMs) this._enqueue(job);
    else this._run(job);
  }

  _enqueue(job) {
    if (this.queue.length >= this.max) {
      const old = this.queue.shift();
      this.stats_.dropped++;
      this.onError(new Error("CRM queue full, oldest job dropped"), { name: old.name, attempts: old.attempts, dropped: true });
    }
    job.due = Date.now() + Math.min(this.maxDelay, this.baseDelay * 2 ** Math.max(0, job.attempts - 1)) * (0.75 + Math.random() * 0.5);
    this.queue.push(job);
    this._schedule();
  }

  _schedule() {
    if (this.timer || !this.queue.length) return;
    const next = Math.min(...this.queue.map((j) => j.due));
    const open = this.state === "open" ? this.openedAt + this.resetMs : 0;
    this.timer = setTimeout(() => { this.timer = null; this._drain(); }, Math.max(5, Math.max(next, open) - Date.now()));
    this.timer.unref?.();
  }

  _drain() {
    const now = Date.now();
    if (this.state === "open" && now - this.openedAt < this.resetMs) return this._schedule();
    const ready = this.queue.filter((j) => j.due <= now);
    // half-open: let exactly one probe through, the rest wait for its verdict
    const batch = this.state === "open" ? ready.slice(0, 1) : ready.slice(0, 20);
    this.queue = this.queue.filter((j) => !batch.includes(j));
    for (const j of batch) this._run(j);
    this._schedule();
  }

  async _run(job) {
    job.attempts++;
    this.inflight++;
    if (this.state === "open") this.state = "half-open";
    try {
      await job.fn(this.client, job.key);
      this.stats_.sent++;
      this.failures = 0;
      this.state = "closed";
    } catch (err) {
      if (!RETRIABLE(err)) { // the CRM understood and refused (validation, scope): retrying cannot help
        this.stats_.dropped++; this.failures = 0; this.state = this.state === "half-open" ? "closed" : this.state;
        this.onError(err, { name: job.name, attempts: job.attempts, dropped: true });
      } else {
        this.failures++;
        if (this.state === "half-open" || this.failures >= this.threshold) { this.state = "open"; this.openedAt = Date.now(); }
        if (job.attempts >= this.maxAttempts) { this.stats_.dropped++; this.onError(err, { name: job.name, attempts: job.attempts, dropped: true }); }
        else { this.stats_.retried++; this._enqueue(job); }
      }
    } finally { this.inflight--; }
  }

  /** Resolves when nothing is queued or in flight. Use on shutdown (with your own deadline) and in tests. */
  async flush(timeoutMs = 10_000) {
    const end = Date.now() + timeoutMs;
    while ((this.queue.length || this.inflight) && Date.now() < end) { this._drain(); await sleep(10); }
    return !this.queue.length && !this.inflight;
  }

  close() { clearTimeout(this.timer); this.timer = null; }

  // ---- sugar: one line per integration point ----
  upsertContact(contact, o) { this.send("contacts.upsert", (c, k) => c.contacts.upsert(contact, { idempotencyKey: k }), o); }
  trackEvent(event, o) { this.send("events.track", (c, k) => c.events.track(event, { idempotencyKey: k }), o); }
  upsertOrder(order, o) { this.send("orders.upsert", (c, k) => c.orders.upsert(order, { idempotencyKey: k }), o); }
  upsertCart(cart, o) { this.send("carts.upsert", (c, k) => c.carts.upsert(cart, { idempotencyKey: k }), o); }
  createTicket(ticket, o) { this.send("tickets.create", (c, k) => c.tickets.create(ticket, { idempotencyKey: k }), o); }
  addTags(contact, tags, o) { this.send("tags.add", (c, k) => c.tags.add(contact, tags, { idempotencyKey: k }), o); }
}
