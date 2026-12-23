import dns from "node:dns";
import net from "node:net";
import { Agent, fetch as undiciFetch } from "undici";
import { env } from "../config/env.js";
import { BadRequestError } from "./errors.js";

/** True for loopback, private, link-local, CGNAT, multicast and unspecified addresses (v4 and v6). */
export function isPrivateIp(ip) {
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith("ff");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** Validates scheme and literal-IP hosts. DNS names are checked again at connect time (rebinding-proof). */
export function assertSafeUrl(raw, { allowPrivate = env.allowPrivateTargets } = {}) {
  let u;
  try { u = new URL(raw); } catch { throw new BadRequestError("Invalid URL"); }
  if (!["https:", "http:"].includes(u.protocol)) throw new BadRequestError("Only http and https URLs are allowed");
  if (u.protocol === "http:" && !allowPrivate) throw new BadRequestError("Use an https URL");
  if (u.username || u.password) throw new BadRequestError("URLs with credentials are not allowed");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!allowPrivate && (net.isIP(host) ? isPrivateIp(host) : /^localhost$|\.local$|\.internal$/i.test(host))) throw new BadRequestError("This address is not allowed");
  return u;
}

function guardedLookup(allowPrivate) {
  return (hostname, opts, cb) => {
    dns.lookup(hostname, { ...opts, all: true }, (err, addrs) => {
      if (err) return cb(err);
      const ok = allowPrivate ? addrs : addrs.filter((a) => !isPrivateIp(a.address));
      if (!ok.length) return cb(new Error("Blocked: destination resolves to a private address"));
      return opts.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
    });
  };
}

/**
 * fetch for calls to customer-supplied URLs: no redirects, timeout, and the connection itself refuses
 * private addresses, so DNS rebinding cannot reach internal services.
 */
export async function safeFetch(url, { allowPrivate = env.allowPrivateTargets, timeoutMs = 10_000, ...init } = {}) {
  assertSafeUrl(url, { allowPrivate });
  const dispatcher = new Agent({ connect: { lookup: guardedLookup(allowPrivate) } });
  try {
    return await undiciFetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(timeoutMs), dispatcher });
  } finally {
    dispatcher.close().catch(() => {});
  }
}
