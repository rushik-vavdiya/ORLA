import { rateLimit } from "express-rate-limit";
import { ApiKey, ApiRequestLog } from "../modules/apikeys/apiKey.model.js";
import { KEY_RE, sha256, hashesEqual } from "../modules/apikeys/apiKey.service.js";
import { hasScope } from "../modules/apikeys/scopes.js";
import { ipAllowed } from "../modules/apikeys/ip.js";
import { runWithTenant } from "../utils/tenantContext.js";
import { AppError, UnauthorizedError, ForbiddenError } from "../utils/errors.js";
import { logger } from "../config/logger.js";

const extract = (req) => {
  const h = req.get("authorization");
  if (h?.toLowerCase().startsWith("bearer ")) return h.slice(7).trim();
  return req.get("x-api-key")?.trim() || null;
};

// One generic message: never reveals whether the key was unknown, revoked, expired or tampered.
const invalid = () => new UnauthorizedError("Invalid or missing API key");
const denied = () => new ForbiddenError("This key is not permitted to perform this request");

/** Per-key limiter. Runs after authentication, so the bucket is the key id. */
const keyLimiter = rateLimit({
  windowMs: 60_000,
  limit: (req) => req.apiKey?.rateLimitPerMin ?? 600,
  keyGenerator: (req) => String(req.apiKey.id),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ error: { code: "rate_limited", message: "Rate limit exceeded for this key", details: null, requestId: req.id } }),
});

/**
 * Authenticates a request with an API key and checks scope, IP and origin.
 * On success sets req.apiKey, binds the tenant for all downstream queries, rate-limits per key
 * and records a usage entry.
 * @param {string} [requiredScope] e.g. "contacts:write"; omit to accept any valid key
 */
export const apiKeyAuth = (requiredScope) => async (req, res, next) => {
  try {
    const raw = extract(req);
    const m = raw && KEY_RE.exec(raw);
    if (!m) throw invalid();
    const prefix = `orla_${m[1]}_${m[2]}`;

    const key = await ApiKey.findOne({ prefix }).select("+keyHash").setOptions({ skipTenant: true }).lean();
    // Hash even when unknown so timing does not reveal existence.
    const candidate = sha256(raw);
    const ok = hashesEqual(key?.keyHash ?? sha256("x"), candidate) && !!key;
    if (!ok || key.revokedAt || (key.expiresAt && key.expiresAt <= new Date())) throw invalid();

    // From here the key is genuine, so even refused requests (wrong scope, IP, origin, rate limit) show up in its log.
    const started = Date.now();
    res.on("finish", () => {
      runWithTenant(key.tenantId, async () => {
        await ApiKey.updateOne({ _id: key._id }, { $set: { lastUsedAt: new Date(), lastUsedIp: req.ip }, $inc: { usageCount: 1 } });
        await ApiRequestLog.create({ keyId: key._id, keyPrefix: key.prefix, method: req.method, path: req.originalUrl.split("?")[0], status: res.statusCode, ip: req.ip, requestId: req.id, durationMs: Date.now() - started });
      }).catch((err) => logger.warn({ err }, "api usage log failed"));
    });

    const origin = req.get("origin");
    if (key.kind === "secret" && origin) throw new AppError(403, "secret_key_in_browser", "Secret keys must not be used from a browser. Use a publishable key.");
    if (key.kind === "publishable" && (!origin || !key.allowedOrigins.includes(origin))) throw denied();
    if (!ipAllowed(key.ipAllowlist, req.ip)) throw denied();
    if (!hasScope(key.scopes, requiredScope)) throw new ForbiddenError(`Missing scope: ${[].concat(requiredScope).join(" or ")}`);

    req.apiKey = { id: String(key._id), tenantId: String(key.tenantId), prefix: key.prefix, kind: key.kind, scopes: key.scopes, rateLimitPerMin: key.rateLimitPerMin, environment: key.environment };
    req.actor = { id: req.apiKey.id, name: `API key ${key.name}`, kind: "api_key" };

    await new Promise((resolve, reject) => keyLimiter(req, res, (e) => (e ? reject(e) : resolve())));
    if (res.headersSent) return;

    if (origin) res.set("Access-Control-Allow-Origin", origin).set("Vary", "Origin");

    // Everything after this line runs scoped to the key's tenant.
    runWithTenant(key.tenantId, () => new Promise((resolve) => { res.on("close", resolve); next(); })).catch(next);
  } catch (e) {
    if (e instanceof AppError && e.status === 401) res.set("WWW-Authenticate", 'Bearer realm="orla-crm"');
    next(e);
  }
};
