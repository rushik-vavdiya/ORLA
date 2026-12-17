import pino from "pino";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";
import { env } from "./env.js";

const isDevelopment = env.NODE_ENV === "development";

/**
 * App-wide pino logger.
 * In development it pretty-prints; in production it writes JSON.
 * Sensitive fields (password, tokens, cookies) are redacted.
 */
export const logger = pino({
  level: isDevelopment ? "debug" : "info",

  base: {
    service: "markethub-api",
    environment: env.NODE_ENV,
  },

  timestamp: pino.stdTimeFunctions.isoTime,

  redact: {
    paths: [
      "password",
      "req.headers.authorization",
      "req.headers.cookie",
      "token",
      "accessToken",
      "refreshToken",
    ],
    censor: "[REDACTED]",
  },

  ...(isDevelopment && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
      },
    },
  }),
});

/**
 * Express middleware that logs every HTTP request and sets X-Request-ID.
 */
export const requestLogger = pinoHttp({
  logger,

  genReqId: (req, res) => {
    const requestId = randomUUID();
    res.setHeader("X-Request-ID", requestId);
    return requestId;
  },

  customLogLevel: (req, res, error) => {
    if (error || res.statusCode >= 500) {
      return "error";
    }

    if (res.statusCode >= 400) {
      return "warn";
    }

    return "info";
  },

  customSuccessMessage: (req, res) => {
    return `${req.method} ${req.url} completed`;
  },

  customErrorMessage: (req, res, error) => {
    return `${req.method} ${req.url} failed`;
  },

  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
    }),

    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});
