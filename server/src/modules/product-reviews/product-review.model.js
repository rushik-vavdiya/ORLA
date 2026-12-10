import mongoose from "mongoose";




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
  },
  {
    timestamps: true,
  }
);


export default mongoose.model("ProductReview", productReviewSchema);