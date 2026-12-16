
import { createServer } from "node:http";
import app from "./app.js";
import { connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { initChatSocket } from "./modules/chat/chat.socket.js";

const startServer = async () => {
  try {
    await connectDB();

    // One server for both the API and Socket.IO (live chat)
    const server = createServer(app);
    initChatSocket(server);

    server.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
