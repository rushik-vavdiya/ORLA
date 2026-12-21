import mongoose from "mongoose";

/**
 * User account: customer, seller, admin, or delivery.
 * Google accounts may have no password (googleId set instead).
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must contain at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      maxlength: [254, "Email is too long"],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },

    // Required only when the user is not a Google-only account
    password: {
      type: String,
      required: [
        function () {
          return !this.googleId;
        },
        "Password is required",
      ],
      minlength: [8, "Password must contain at least 8 characters"],
      maxlength: [128, "Password is too long"],
      select: false,
    },

    // Old Google sign-in id (Google login was replaced by the Auth starter's
    // email + password flow; kept so existing records stay valid)
    googleId: {
      type: String,
      trim: true,
      select: false,
    },

    // Fields added with the Auth starter
    phone: {
      type: String,
      trim: true,
      default: undefined,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    // Access tokens issued before this time are rejected
    passwordChangedAt: {
      type: Date,
      default: null,
    },

    role: {
      type: String,
      enum: {
        values: ["customer", "seller", "admin", "delivery"],
        message: "Invalid user role",
      },
      default: "customer",
      required: true,
    },

    // Cloudinary upload has publicId; external URL-only images are never deleted there
    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
      required: true,
    },

    // Short-lived OTP for forgot-password (cleared after use / expiry)
    passwordResetOtp: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.index({ email: 1 }, { unique: true, name: "uniq_users_email" });

userSchema.index(
  { phone: 1 },
  {
    unique: true,
    partialFilterExpression: { phone: { $type: "string" } },
    name: "uniq_users_phone",
  }
);

userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: { googleId: { $type: "string" } },
    name: "uniq_users_google_id",
  }
);

userSchema.virtual("sellerProfile", {
  ref: "Seller",
  localField: "_id",
  foreignField: "user",
  justOne: true,
});

userSchema.methods.isActive = function () {
  return this.status === "active";
};

/** Finds a user by email (trimmed + lowercased). */
userSchema.statics.findByEmail = function (email) {
  return this.findOne({
    email: email.trim().toLowerCase(),
  });
};

const User = mongoose.model("User", userSchema);

export default User;
