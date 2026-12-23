import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
let mem;

/** Starts an isolated in-memory MongoDB and waits for every index (unique constraints must exist before tests). */
export async function startDb() {
  mem = await MongoMemoryServer.create();
  await mongoose.connect(mem.getUri("test"));
  await import("../src/modules/index.js");
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}
export async function stopDb() {
  await mongoose.disconnect();
  await mem?.stop();
}
export const oid = () => new mongoose.Types.ObjectId();
