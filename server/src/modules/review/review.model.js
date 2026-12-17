import mongoose from 'mongoose'

/**
 * Website review (ORLA platform feedback, not product or seller).
 * Optional photos/video live in `media` (Cloudinary).
 */
const reviewMediaSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['image', 'video'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true }
  },
  { _id: false }
)

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number from 1 to 5'
      }
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    media: {
      type: [reviewMediaSchema],
      default: []
    },
    // Admin can hide bad/spam reviews from the public site
    isHidden: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

export default mongoose.model('Review', reviewSchema)