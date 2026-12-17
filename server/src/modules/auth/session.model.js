import mongoose from "mongoose";

/**
 * Login session store for refresh tokens.
 * We store only a hash of the refresh token, never the raw value.
 */
const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    refreshTokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    // Set when the session is logged out or rotated
    revokedAt: {
      type: Date,
      default: null,
    },

    // Points to the newer session after a successful refresh rotation
    replacedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// MongoDB TTL: remove documents after expiresAt
sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: "ttl_session_expiry" }
);

// Fast lookup of a user's active sessions
sessionSchema.index(
  { user: 1, revokedAt: 1 },
  { name: "idx_user_active_sessions" }
);

const Session = mongoose.model("Session", sessionSchema);

export default Session;
