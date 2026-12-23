const cur = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const money = (n, c = "INR") => (n == null ? "-" : `${c === "INR" ? "₹" : c + " "}${cur.format(Math.round(n))}`);
export const num = (n) => (n == null ? "-" : cur.format(n));
export const pct = (f) => (f == null ? "-" : `${Math.round(f * 100)}%`);
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function ago(d) {
  if (!d) return "never";
  const s = (new Date(d) - Date.now()) / 1000, a = Math.abs(s);
  if (a < 45) return "just now";
  for (const [lim, unit, div] of [[3600, "minute", 60], [86400, "hour", 3600], [2592000, "day", 86400], [31536000, "month", 2592000], [Infinity, "year", 31536000]]) if (a < lim) return rtf.format(Math.round(s / div), unit);
  return "";
}
export const dateTime = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-");
export const day = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-");
export const fullName = (c) => [c?.firstName, c?.lastName].filter(Boolean).join(" ") || c?.email || "Unnamed";
export const initials = (s = "") => s.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("") || "?";
export const cx = (...a) => a.filter(Boolean).join(" ");
export const humanize = (s = "") => s.replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
export function download(blob, name) { const u = URL.createObjectURL(blob); const a = Object.assign(document.createElement("a"), { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
export const useDebounced = null;
