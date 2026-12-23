export interface OrlaCRMOptions {
  apiKey: string;
  /** Default http://localhost:5100 */
  baseUrl?: string;
  /** Per-attempt timeout, default 10000 */
  timeoutMs?: number;
  /** Retries after the first attempt for network errors, 429 and 5xx. Default 2 */
  maxRetries?: number;
  fetch?: typeof fetch;
}

export type LifecycleStage = "subscriber" | "lead" | "mql" | "sql" | "customer" | "churned";
export type CustomFieldValue = string | number | boolean | null | string[];

export interface ContactInput {
  email?: string;
  externalId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  city?: string;
  country?: string;
  source?: string;
  lifecycleStage?: LifecycleStage;
  leadScore?: number;
  tags?: string[];
  customFields?: Record<string, CustomFieldValue>;
  consent?: { marketing: boolean };
  unsubscribed?: boolean;
}

export interface Contact extends ContactInput {
  id: string;
  lifetimeValue?: number;
  orderCount?: number;
  lastActivityAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactRef { email?: string; externalId?: string }
export interface WriteOptions { idempotencyKey?: string }

export interface ListContactsQuery {
  limit?: number;
  cursor?: string;
  fields?: string[];
  q?: string;
  email?: string;
  externalId?: string;
  lifecycleStage?: LifecycleStage;
  tag?: string;
  source?: string;
  createdAfter?: Date | string;
  createdBefore?: Date | string;
  updatedAfter?: Date | string;
}

export interface EventInput {
  type: string;
  contact: ContactRef;
  properties?: Record<string, unknown>;
  occurredAt?: Date | string;
  traits?: { firstName?: string; lastName?: string };
}

export class OrlaError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
  requestId?: string;
}

export class OrlaCRM {
  constructor(options: OrlaCRMOptions);
  contacts: {
    upsert(data: ContactInput, o?: WriteOptions): Promise<{ data: Contact; created: boolean }>;
    get(id: string): Promise<{ data: Contact }>;
    update(id: string, patch: Partial<ContactInput>, o?: WriteOptions): Promise<{ data: Contact }>;
    delete(id: string): Promise<null>;
    list(query?: ListContactsQuery): Promise<{ data: Contact[]; nextCursor: string | null }>;
    listAll(query?: Omit<ListContactsQuery, "cursor">): AsyncGenerator<Contact>;
  };
  events: {
    track(event: EventInput, o?: WriteOptions): Promise<{ data: { id: string; type: string; contactId: string; occurredAt: string }; replayed: boolean }>;
  };
  deals: { create(deal: DealInput, o?: WriteOptions): Promise<{ data: Deal; replayed: boolean }> };
  orders: { upsert(order: OrderInput, o?: WriteOptions): Promise<{ data: Record<string, unknown>; created: boolean; changed: boolean }> };
  carts: { upsert(cart: CartInput, o?: WriteOptions): Promise<{ data: { id: string; status: string; total: number; items: number } }> };
  tickets: { create(ticket: TicketInput, o?: WriteOptions): Promise<{ data: { id: string; number: number; status: string; priority: string }; replayed: boolean }> };
  tags: { add(contact: ContactRef, tags: string[], o?: WriteOptions): Promise<{ data: Contact }> };
  me(): Promise<{ data: { tenant: { name: string; slug: string }; key: { prefix: string; kind: string; environment: string; scopes: string[] } } }>;
  health(): Promise<{ ok: boolean; service: string; db: string }>;
}

export default OrlaCRM;

export interface LineItem { sku?: string; productId?: string; name: string; category?: string; qty?: number; price?: number }
export interface OrderInput { externalId: string; number?: string; contact: ContactInput; status?: "placed" | "paid" | "shipped" | "delivered" | "cancelled" | "refunded"; currency?: string; total: number; subtotal?: number; discount?: number; shipping?: number; tax?: number; refundedAmount?: number; items?: LineItem[]; placedAt?: string | Date; source?: string }
export interface CartInput { cartId?: string; contact: ContactInput; items: LineItem[]; total?: number; currency?: string; checkoutUrl?: string }
export interface TicketInput { subject: string; description?: string; priority?: "low" | "normal" | "high" | "urgent"; tags?: string[]; contact: ContactInput; channel?: string; externalId?: string }
export interface DealInput {
  title: string;
  value?: number;
  currency?: string;
  /** Pipeline name is not accepted: use ids from the CRM. Omit to use the default pipeline and its first stage. */
  pipelineId?: string;
  stageId?: string;
  contactId?: string;
  /** Create or match the contact inline */
  contact?: ContactInput;
  expectedCloseDate?: Date | string;
}

export interface Deal {
  id: string;
  title: string;
  value: number;
  currency: string;
  status: "open" | "won" | "lost";
  pipelineId: string;
  stageId: string;
  contactId?: string;
  expectedCloseDate?: string;
  rotting: boolean;
}
