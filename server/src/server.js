import app from "./app.js";
import { connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { refreshPaths } from "./modules/category/category-path.js";
import { startSocketServer } from "./config/socket.js";
import { migrateAuthData } from "./modules/auth/auth.migrate.js";

/**
 * Warms the in-memory catalogue cache so the first visitor is faster.
 * Failures are ignored — the API still works without a warm cache.
 */
const warmCatalogueCache = () => {
  const paths = [
    "categories",
    "site-settings",
    "products/featured",
    "products/best-sellers",
    "products/featured-sellers",
    "products/offers",
    "products/sellers",
    "products/all?page=1&limit=8&category=women&sortBy=publishedAt&order=desc",
    "products/all?page=1&limit=8&category=men&sortBy=publishedAt&order=desc",
    "products/all?page=1&limit=1&sortBy=publishedAt&order=desc",
    "products/all?page=1&limit=12&sortBy=rating",
    "products/all?page=1&limit=12&category=women&sortBy=rating&order=desc",
    "products/all?page=1&limit=12&category=women",
    "products/all?page=1&limit=10",
  ];

  for (const path of paths) {
    fetch(`http://localhost:${env.PORT}/api/v1/${path}`).catch(() => {});
  }
};

/**
 * Starts MongoDB, Express, and Socket.IO.
 */
const startServer = async () => {
  try {
    // Step 1: connect to MongoDB
    await connectDB();

    // Step 1b: move older users / sessions to the Auth starter format
    await migrateAuthData();

    // Step 2: fill missing category paths for older documents
    await refreshPaths();

    // Step 3: listen for HTTP requests
    const httpServer = app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT}`);
      warmCatalogueCache();
    });

    // Step 4: attach live updates on the same port
    startSocketServer(httpServer);
  } catch (error) {
    logger.fatal({ err: error }, "Server startup failed");
    process.exit(1);
  }
};

startServer();
