import mongoose from "mongoose";




// Photos and video added to a review (stored on Cloudinary)
const reviewMediaSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["image", "video"], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const productReviewSchema = new mongoose.Schema(
  {
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 0.5,
        max: 5,
        // Whole or half stars only: 0.5, 1, 1.5 … 5
        validate: {
            validator: value => Number.isInteger(value * 2),
            message: 'Rating must be in half-star steps',
        },
    },
    headline: {
        type: String,
        trim: true,
        maxlength: 100,
    },
    comment: {
        type: String,
        trim: true,
        maxlength: 1000,
    },
    media: {
        type: [reviewMediaSchema],
        default: [],
    },
    isHidden: {
        type: Boolean,
        default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Speeds up catalogue rating sorts and product review lists
productReviewSchema.index({ productId: 1, isHidden: 1 });

export default mongoose.model("ProductReview", productReviewSchema);