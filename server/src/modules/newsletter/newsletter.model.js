import mongoose from "mongoose";

/** One row per newsletter signup email (no separate "confirmed" flag). */
const newsletterSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Newsletter = mongoose.model("Newsletter", newsletterSchema);

export default Newsletter;