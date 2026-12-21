import mongoose from "mongoose";
import User from "../user/user.model.js";
import { Session } from "./session.model.js";
import { logger } from "../../config/logger.js";

/**
 * Runs on every server start; does nothing once the data is up to date.
 * Moves data from ORLA's old auth to the Auth starter's auth:
 * 1. Users created before email verification existed are marked verified,
 *    so nobody is locked out.
 * 2. Old sessions (refreshTokenHash / revokedAt format) are removed, together
 *    with their unique index, which would otherwise reject every new session.
 *    Everyone who was logged in simply logs in once more.
 */
export const migrateAuthData = async () => {
  const verified = await User.updateMany(
    { isEmailVerified: mongoose.trusted({ $exists: false }) },
    { $set: { isEmailVerified: true } }
  );

  const oldSessions = await Session.deleteMany({
    tokenHash: mongoose.trusted({ $exists: false }),
  });

  const indexes = await Session.collection.indexes().catch(() => []);
  for (const name of ["refreshTokenHash_1", "idx_user_active_sessions", "ttl_session_expiry"]) {
    if (indexes.some((index) => index.name === name)) {
      await Session.collection.dropIndex(name);
    }
  }
  await Session.syncIndexes();

  if (verified.modifiedCount || oldSessions.deletedCount) {
    logger.info(
      { verifiedUsers: verified.modifiedCount, removedOldSessions: oldSessions.deletedCount },
      "Auth data migrated to the Auth starter format"
    );
  }
};
