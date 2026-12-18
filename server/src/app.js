import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import { requestLogger } from "./config/logger.js";
import { apiLimiter, corsMiddleware, helmetMiddleware } from "./config/security.js";
import { compressMiddleware } from "./middlewares/compress.middleware.js";
import { clearCacheOnWrite } from "./middlewares/cache.middleware.js";
import { notFoundMiddleware } from "./middlewares/notFound.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import v1Router from "./routes/v1.routes.js";

const app = express();
const serverDir = path.dirname(fileURLToPath(import.meta.url));
const flagIconsDir = path.resolve(
  serverDir,
  "../node_modules/flag-icons/flags/4x3"
);

// 1. Log every request and attach requestId
app.use(requestLogger);

// 2. Parse JSON and form bodies
app.use(
  express.json({
    limit: "100kb",
  })
);

app.use(
  express.urlencoded({
    extended: false,
    limit: "100kb",
    parameterLimit: 100,
  })
);

// 3. Cookies (refresh token), security headers, CORS, rate limit, gzip, cache bust
app.use(cookieParser());
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(apiLimiter);
app.use(compressMiddleware);
app.use(clearCacheOnWrite);

// Country flag SVGs: /flags/in.svg → flag-icons 4x3
app.use(
  "/flags",
  express.static(flagIconsDir, {
    maxAge: "30d",
    immutable: true,
    fallthrough: true,
  })
);

// 4. Health check (no /api prefix)
app.get("/health", (req, res) => {
  req.log.info("Health endpoint accessed");

  res.status(200).json({
    success: true,
    message: "E-commerce API is running",
  });
});

// 5. All versioned API routes
app.use("/api/v1", v1Router);

// 6. 404 then central error handler (order matters)
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
