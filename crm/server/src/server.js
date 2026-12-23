import http from "node:http";
import app from "./app.js";
import "./modules/index.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { attachSocket, closeSocket } from "./realtime/socket.js";
import { startWorker, stopWorker } from "./jobs/queue.js";
import { startScheduler, stopScheduler } from "./jobs/scheduler.js";

await connectDb();
const server = http.createServer(app);
attachSocket(server);
startWorker();
startScheduler();

server.listen(env.port, () => logger.info(`ORLA CRM server listening on http://localhost:${env.port}`));

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.close();
  await closeSocket();
  stopScheduler();
  await stopWorker();
  await disconnectDb();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
