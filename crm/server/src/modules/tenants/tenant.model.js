import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    branding: { logoUrl: String, accent: { type: String, default: "#9A4E32" } },
    retentionDays: { type: Number, default: 730 },
    settings: {
      cartAbandonMinutes: { type: Number, default: 60, min: 5, max: 10080 },
      rfmComputedAt: Date,
      aiEnabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true, versionKey: false }
);

export const Tenant = mongoose.models.Tenant || mongoose.model("Tenant", schema);
