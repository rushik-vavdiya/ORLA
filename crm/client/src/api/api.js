import { createApi } from "@reduxjs/toolkit/query/react";

/**
 * One generic RTK Query endpoint pair keeps ~100 API calls tiny.
 *   useGet(url, params, { tag })     cached GET, re-fetched when its tag is invalidated
 *   useSend()  -> send({ url, method, body, invalidates: ["Contacts"], optimistic: {...} })
 * Errors always arrive as { status, code, message, details }.
 */
/** Full address of the backend, from client/.env (VITE_API_URL). Empty means same address as the page (dev proxy). */
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor({ status, code, message, details }) { super(message); this.status = status; this.code = code; this.details = details; }
}

const qs = (p) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(p ?? {})) if (v !== undefined && v !== null && v !== "") s.set(k, Array.isArray(v) ? v.join(",") : String(v));
  const t = s.toString();
  return t ? `?${t}` : "";
};

export async function request({ url, method = "GET", params, body, raw, headers }) {
  let res;
  try {
    res = await fetch(`${API_URL}/api/crm${url}${qs(params)}`, { method, credentials: "include", headers: { ...(body !== undefined && !raw && { "Content-Type": "application/json" }), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  } catch { throw new ApiError({ status: 0, code: "network", message: "Cannot reach the server. Check your connection." }); }
  if (res.status === 204) return { data: null };
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("json")) { if (!res.ok) throw new ApiError({ status: res.status, code: "error", message: `Request failed (${res.status})` }); return { blob: await res.blob(), headers: res.headers }; }
  const json = await res.json();
  if (!res.ok) throw new ApiError({ status: res.status, ...(json.error ?? { code: "error", message: "Request failed" }) });
  return json;
}

const baseQuery = async (args) => {
  try { return { data: await request(args) }; }
  catch (e) { return { error: { status: e.status, code: e.code, message: e.message, details: e.details } }; }
};

export const TAGS = ["Me", "Contacts", "Contact", "Timeline", "Companies", "Deals", "Pipelines", "Tasks", "Segments", "Campaigns", "Templates", "Threads", "Automations", "Runs", "Tickets", "Orders", "Commerce", "Reports", "Team", "Notifications", "Keys", "Webhooks", "Views", "Fields", "Tags", "Settings", "Audit", "Requests", "Ai"];

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: TAGS,
  keepUnusedDataFor: 120,
  // The cache key is the URL plus params only (the tags are bookkeeping), so optimistic updates can find a list by its URL.
  serializeQueryArgs: ({ endpointName, queryArgs }) => endpointName + JSON.stringify({ url: queryArgs.url, params: queryArgs.params }),
  endpoints: (b) => ({
    get: b.query({
      query: ({ url, params }) => ({ url, params }),
      providesTags: (r, e, a) => (a.tags ?? []).map((type) => ({ type })),
    }),
    send: b.mutation({
      query: ({ url, method = "POST", body, raw, params, headers }) => ({ url, method, body, raw, params, headers }),
      invalidatesTags: (r, e, a) => (e ? [] : (a.invalidates ?? []).map((type) => ({ type }))),
      // Optimistic update: patch a cached GET right away, roll back if the server refuses.
      async onQueryStarted(a, { dispatch, queryFulfilled }) {
        if (!a.optimistic) return;
        const patches = [].concat(a.optimistic).map((o) => dispatch(api.util.updateQueryData("get", { url: o.url, params: o.params }, o.recipe)));
        try { await queryFulfilled; } catch { patches.forEach((p) => p.undo()); }
      },
    }),
  }),
});

import { useCallback } from "react";
/** useGet("/contacts", { limit: 25 }, { tag: "Contacts" }) */
export function useGet(url, params, { tag, tags, skip, poll } = {}) {
  return api.useGetQuery({ url, params, tags: tags ?? (tag ? [tag] : []) }, { skip, pollingInterval: poll });
}
/** const send = useSend();  await send({ url, method, body, invalidates: ["Contacts"] }) -> response JSON, throws ApiError */
export function useSend() {
  const [trigger] = api.useSendMutation();
  return useCallback(async (args) => {
    const r = await trigger(args);
    if (r.error) throw new ApiError(r.error);
    return r.data;
  }, [trigger]);
}
