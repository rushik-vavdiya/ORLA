import type { OrlaCRM, OrlaCRMOptions, ContactInput, EventInput, OrderInput, CartInput, TicketInput, ContactRef } from "./index.js";

export interface ResilientOptions extends OrlaCRMOptions {
  breaker?: { failureThreshold?: number; resetMs?: number };
  queue?: { max?: number; maxAttempts?: number; baseDelayMs?: number; maxDelayMs?: number };
  onError?: (err: Error, info: { name: string; attempts: number; dropped: boolean }) => void;
}
export class ResilientCRM {
  constructor(options: ResilientOptions);
  client: OrlaCRM;
  stats(): { state: "closed" | "open" | "half-open"; queued: number; inflight: number; sent: number; retried: number; dropped: number };
  send(name: string, fn: (client: OrlaCRM, idempotencyKey: string) => Promise<unknown>, o?: { idempotencyKey?: string }): void;
  flush(timeoutMs?: number): Promise<boolean>;
  close(): void;
  upsertContact(contact: ContactInput, o?: { idempotencyKey?: string }): void;
  trackEvent(event: EventInput, o?: { idempotencyKey?: string }): void;
  upsertOrder(order: OrderInput, o?: { idempotencyKey?: string }): void;
  upsertCart(cart: CartInput, o?: { idempotencyKey?: string }): void;
  createTicket(ticket: TicketInput, o?: { idempotencyKey?: string }): void;
  addTags(contact: ContactRef, tags: string[], o?: { idempotencyKey?: string }): void;
}
