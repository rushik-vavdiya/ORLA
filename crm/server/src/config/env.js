const int = (v, d) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: int(process.env.CRM_PORT, 5100),
  clientUrl: process.env.CRM_CLIENT_URL || `http://localhost:${int(process.env.CRM_CLIENT_PORT, 5200)}`,
  // Empty MONGO_URI = embedded in-memory MongoDB persisted to MONGO_DATA_DIR (dev only)
  mongoUri: process.env.MONGO_URI || "",
  mongoDataDir: process.env.MONGO_DATA_DIR || ".data/mongo",
  mongoDbName: process.env.MONGO_DB_NAME || "orla_crm",
  // true when the web app and the API are on different sites (e.g. Vercel + Render): the login cookie must then be SameSite=None
  crossSite: process.env.CRM_CROSS_SITE === "true",
  trustProxy: process.env.TRUST_PROXY === "true" ? 1 : false,
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret",
  allowPrivateTargets: process.env.ALLOW_PRIVATE_TARGETS === "true" || (process.env.NODE_ENV || "development") !== "production",
  secretsKey: process.env.SECRETS_KEY || process.env.JWT_SECRET || "dev-only-secret",
  ai: { provider: (process.env.AI_PROVIDER || "none").toLowerCase(), apiKey: process.env.AI_API_KEY || "", model: process.env.AI_MODEL || "", baseUrl: process.env.AI_BASE_URL || "", timeoutMs: int(process.env.AI_TIMEOUT_MS, 20000) },
  publicUrl: (process.env.CRM_PUBLIC_URL || `http://localhost:${int(process.env.CRM_PORT, 5100)}`).replace(/\/+$/, ""),
};
