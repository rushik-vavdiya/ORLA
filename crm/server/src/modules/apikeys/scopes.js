export const RESOURCES = ["contacts", "companies", "deals", "events", "orders", "carts", "tickets", "tags", "webhooks", "emails"];
export const SCOPES = [
  "contacts:read", "contacts:write", "contacts:upsert", "contacts:delete",
  "companies:read", "companies:write",
  "deals:read", "deals:write",
  "events:write", "orders:write", "carts:write",
  "tickets:read", "tickets:write", "tags:write", "webhooks:manage", "emails:write",
];
/** Scopes a publishable (browser) key may ever hold. */
export const PUBLISHABLE_SCOPES = ["events:write", "contacts:upsert"];

/** Valid: "*", "resource:*" or a listed scope. */
export const isValidScope = (s) =>
  s === "*" || SCOPES.includes(s) || (s.endsWith(":*") && RESOURCES.includes(s.slice(0, -2)));

/** @param {string|string[]} [required] one scope, or an array meaning "any of these" */
export function hasScope(granted, required) {
  if (!required) return true;
  if (Array.isArray(required)) return required.some((r) => hasScope(granted, r));
  const [resource] = required.split(":");
  return granted.includes("*") || granted.includes(required) || granted.includes(`${resource}:*`);
}
