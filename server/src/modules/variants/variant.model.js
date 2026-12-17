// MongoDB shape for one sellable SKU under a product (size/color, price, stock, images).
import mongoose from 'mongoose'

const variantImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      required: true
    }
  },
  { _id: true }
)

const variantSchema = new mongoose.Schema(
  {
    // Who owns this row (seller panel APIs always filter by sellerId).
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    variantName: {
      type: String,
      required: true
    },
    images: {
      type: [variantImageSchema],
      default: [],
      validate: {
        validator: images => images.length <= 10,
        message: 'Maximum 10 variant images allowed'
      }
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64
    },
    // Prices are whole paise (like the product's pricePaise).
    // comparablePrice is the original price; 0 means no discount.
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger
    },
    comparablePrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger
    }
  },
  {
    timestamps: true
  }
)

variantSchema.index({ sellerId: 1, createdAt: -1 })
variantSchema.index({ productId: 1, sku: 1 }, { unique: true })

const Variant = mongoose.model('Variant', variantSchema)
export default Variant
