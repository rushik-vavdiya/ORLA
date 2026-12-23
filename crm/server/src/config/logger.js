import pino from "pino";
import { env } from "./env.js";

/** Structured logger. Secrets and auth headers are redacted. */
export const logger = pino({
  level: process.env.LOG_LEVEL || (env.nodeEnv === "test" ? "silent" : "info"),
  redact: ["req.headers.authorization", "req.headers.cookie", 'req.headers["x-api-key"]', "*.password", "*.passwordHash", "*.secret"],
  transport: env.nodeEnv === "development" ? { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss" } } : undefined,
});
