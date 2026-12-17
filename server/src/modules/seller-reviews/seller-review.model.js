import mongoose from 'mongoose'

/**
 * Customer review for an approved seller store (text only, no media).
 * One review per user per store (unique index).
 */
const sellerReviewSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 0.5,
      max: 5,
      validate: {
        validator: value => Number.isInteger(value * 2),
        message: 'Rating must be in half-star steps'
      }
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ''
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    isHidden: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

sellerReviewSchema.index(
  { sellerId: 1, userId: 1 },
  { unique: true, name: 'uniq_seller_review_per_user' }
)
sellerReviewSchema.index(
  { sellerId: 1, createdAt: -1 },
  { name: 'idx_seller_reviews_recent' }
)

export default mongoose.model('SellerReview', sellerReviewSchema)