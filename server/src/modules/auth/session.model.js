
import mongoose from "mongoose";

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

    revokedAt: {
      type: Date,
      default: null,
    },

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

// Automatically remove expired session documents eventually
sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: "ttl_session_expiry" }
);

// Find a user's active sessions efficiently
sessionSchema.index(
  { user: 1, revokedAt: 1 },
  { name: "idx_user_active_sessions" }
);

const Session = mongoose.model("Session", sessionSchema);

export default Session;
