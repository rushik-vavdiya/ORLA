const clean = (ip = "") => ip.replace(/^::ffff:/, "");
const toInt = (ip) => ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
const isV4 = (ip) => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip);

/** Exact IP or IPv4 CIDR match. An empty allowlist allows everything. */
export function ipAllowed(list, rawIp) {
  if (!list?.length) return true;
  const ip = clean(rawIp);
  return list.some((entry) => {
    if (!entry.includes("/")) return clean(entry) === ip;
    const [base, bits] = entry.split("/");
    if (!isV4(base) || !isV4(ip)) return false;
    const mask = Number(bits) === 0 ? 0 : (~0 << (32 - Number(bits))) >>> 0;
    return (toInt(base) & mask) === (toInt(ip) & mask);
  });
}
