
import express from "express";
import cookieParser from "cookie-parser";
import { requestLogger } from "./config/logger.js";
import { notFoundMiddleware } from "./middlewares/notFound.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { compressMiddleware } from "./middlewares/compress.middleware.js";
import { clearCacheOnWrite } from "./middlewares/cache.middleware.js";
import v1Router from "./routes/v1.routes.js";
import { apiLimiter, corsMiddleware, helmetMiddleware } from "./config/security.js";

const app = express();

// 1. Request logging
app.use(requestLogger);

// 2. Parse incoming request bodies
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

app.use(cookieParser());
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(apiLimiter);
app.use(compressMiddleware);
app.use(clearCacheOnWrite);


// 3. Health endpoint
app.get("/health", (req, res) => {
  req.log.info("Health endpoint accessed");

  res.status(200).json({
    success: true,
    message: "E-commerce API is running",
  });
});
app.use("/api/v1", v1Router);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
