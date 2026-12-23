import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage();

/** Runs fn with a tenant bound to the async context. Every tenant-scoped query reads it. */
export const runWithTenant = (tenantId, fn) => store.run({ tenantId: String(tenantId) }, async () => await fn());
export const currentTenantId = () => store.getStore()?.tenantId ?? null;
