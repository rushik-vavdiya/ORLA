import mongoose from "mongoose";

/** Nested store address on the Seller document (not the Address collection). */
const storeAddressSchema = new mongoose.Schema(
  {
    addressLine1: { type: String, trim: true, maxlength: 200 },
    addressLine2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 100 },
  },
  { _id: false }
);

/**
 * Seller / store profile linked to one User.
 * approvalStatus: pending → approved | rejected | suspended
 */
const sellerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Seller owner is required"],
    },

    storeName: {
      type: String,
      required: [true, "Store name is required"],
      trim: true,
      minlength: [2, "Store name must contain at least 2 characters"],
      maxlength: [100, "Store name cannot exceed 100 characters"],
    },

    storeSlug: {
      type: String,
      required: [true, "Store slug is required"],
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Store slug can contain lowercase letters, numbers and hyphens",
      ],
    },

    sellerType: {
      type: String,
      enum: ["individual", "boutique", "brand"],
    },

    contactName: {
      type: String,
      trim: true,
      maxlength: [80, "Contact name cannot exceed 80 characters"],
      default: "",
    },

    contactPhone: {
      type: String,
      trim: true,
      maxlength: [20, "Contact phone cannot exceed 20 characters"],
      default: "",
    },

    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, "Contact email is too long"],
      default: "",
    },

    storeAddress: {
      type: storeAddressSchema,
      default: undefined,
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
      default: "",
    },

    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      required: true,
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
      default: "",
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    resubmittedAt: {
      type: Date,
      default: null,
    },

    logo: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    followers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Old data: storeAddress was sometimes a plain string
sellerSchema.pre("init", function (data) {
  if (typeof data.storeAddress === "string") {
    const addressLine1 = data.storeAddress.trim();
    data.storeAddress = addressLine1 ? { addressLine1 } : undefined;
  }
});

sellerSchema.index({ user: 1 }, { unique: true, name: "uniq_seller_user" });

sellerSchema.index(
  { storeSlug: 1 },
  { unique: true, name: "uniq_seller_store_slug" }
);

sellerSchema.index(
  { approvalStatus: 1, createdAt: -1 },
  { name: "idx_seller_approval_created" }
);

sellerSchema.index({ followers: 1 }, { name: "idx_seller_followers" });

sellerSchema.methods.isApproved = function () {
  return this.approvalStatus === "approved";
};

sellerSchema.statics.findApproved = function () {
  return this.find({ approvalStatus: "approved" });
};

const Seller = mongoose.model("Seller", sellerSchema);

export default Seller;
