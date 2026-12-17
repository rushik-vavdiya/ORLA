import mongoose from "mongoose";

/**
 * A delivery address saved by a customer.
 * (Sellers store their shop address on the Seller document, not here.)
 */
const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    label: {
      type: String,
      enum: ["home", "work", "other"],
      default: "home",
    },

    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true },
    addressLine1: { type: String, required: true, trim: true, maxlength: 200 },
    addressLine2: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: {
      type: String,
      required: true,
      trim: true,
      default: "India",
    },

    // At most one default per user (enforced in address.service)
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, strict: true }
);

addressSchema.index({ userId: 1, createdAt: -1 });

const Address = mongoose.model("Address", addressSchema);

export default Address;
