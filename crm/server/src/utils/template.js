const VAR = /\{\{\s*([A-Za-z0-9_.]+)\s*(?:\|\s*([^}]*?))?\s*\}\}/g;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pick = (obj, path) => path.split(".").reduce((o, k) => (o && typeof o === "object" && Object.hasOwn(o, k) ? o[k] : undefined), obj);

/**
 * Replaces {{variable}} and {{variable|fallback}} using `vars`.
 * With html:true values are HTML-escaped, so contact data can never inject markup.
 * URLs listed in `raw` (e.g. unsubscribeUrl) are inserted as-is but still attribute-safe.
 */
export function render(text = "", vars = {}, { html = false, raw = [] } = {}) {
  return text.replace(VAR, (_, name, fallback) => {
    const v = pick(vars, name);
    const val = v === undefined || v === null || v === "" ? (fallback ?? "") : Array.isArray(v) ? v.join(", ") : v;
    if (!html) return String(val);
    return raw.includes(name) ? String(val).replace(/"/g, "%22").replace(/</g, "%3C") : esc(val);
  });
}

/** Variable names used in a template. */
export const variablesIn = (text = "") => [...new Set([...text.matchAll(VAR)].map((m) => m[1]))];
