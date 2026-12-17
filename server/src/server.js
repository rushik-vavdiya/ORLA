
import app from "./app.js";
import { connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { refreshPaths } from "./modules/category/category-path.js";
import { startSocketServer } from "./config/socket.js";

// Loads the home page data once at start, so the first visitor does not wait
const warmCache = () => {
  const paths = [
    "categories",
    "products/featured",
    "products/best-sellers",
    "products/featured-sellers",
    "products/offers",
    "products/sellers",
  ];

  for (const path of paths) {
    fetch(`http://localhost:${env.PORT}/api/v1/${path}`).catch(() => {});
  }
};

const startServer = async () => {
  try {
    await connectDB();
    await refreshPaths(); // fills the path of older categories

    const httpServer = app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
      warmCache();
    });

    // Live updates (Socket.IO) use the same server and port
    startSocketServer(httpServer);

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
