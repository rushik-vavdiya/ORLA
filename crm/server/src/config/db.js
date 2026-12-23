import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "./logger.js";

let memory = null;
let uriFile = null;

/** Connects to MONGO_URI, or starts an embedded MongoDB when none is configured. */
export async function connectDb(uri = env.mongoUri) {
  if (!uri && env.nodeEnv === "production") throw new Error("MONGO_URI is not set. In production the CRM needs a real MongoDB connection string (for example MongoDB Atlas): add it in your host's environment settings.");
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const dbPath = path.resolve(env.mongoDataDir);
    uriFile = `${dbPath}.uri`;
    // A second process (npm run seed) can join the embedded database a running server already started.
    if (fs.existsSync(uriFile)) {
      const shared = fs.readFileSync(uriFile, "utf8").trim();
      try { await mongoose.connect(shared, { serverSelectionTimeoutMS: 1500 }); logger.info("Joined the running embedded MongoDB"); uriFile = null; return mongoose.connection; } catch { /* stale file: start our own */ }
    }
    fs.mkdirSync(dbPath, { recursive: true });
    memory = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: "wiredTiger" } });
    uri = memory.getUri(env.mongoDbName);
    fs.writeFileSync(uriFile, uri);
    logger.info("Embedded MongoDB started (set MONGO_URI to use a real server)");
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
  if (memory) await memory.stop();
  if (uriFile) fs.rmSync(uriFile, { force: true });
  uriFile = null;
  memory = null;
}
