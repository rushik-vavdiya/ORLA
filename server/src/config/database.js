import mongoose from "mongoose";
mongoose.set("sanitizeFilter", true);
import { env } from "./env.js";
import { logger } from "./logger.js";

mongoose.connection.on("connected", () => {
  logger.info("MongoDB connection established");
});

mongoose.connection.on("error", (error) => {
  logger.error(
    { err: error },
    "MongoDB connection error"
  );
});

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB connection disconnected");
});

export const connectDB = async () => {
  try {
    const connection = await mongoose.connect(
      env.MONGODB_URI,
      {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      }
    );

    logger.info(
      {
        host: connection.connection.host,
        database: connection.connection.name,
      },
      "MongoDB connected successfully"
    );

    return connection;
  } catch (error) {
    logger.fatal(
      { err: error },
      "MongoDB initial connection failed"
    );

    throw error;
  }
};

export const disconnectDatabase = async () => {
  try {
    await mongoose.disconnect();

    logger.info("MongoDB disconnected successfully");
  } catch (error) {
    logger.error(
      { err: error },
      "MongoDB disconnection failed"
    );

    throw error;
  }
};