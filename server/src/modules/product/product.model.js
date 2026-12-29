import mongoose from 'mongoose'

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true
    },

    publicId: {
      type: String,
      required: true
    },

    altText: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ''
    },

    position: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    _id: true
  }
)

const productSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true
    },

    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: 2,
      maxlength: 200
    },

    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid product slug']
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000
    },

    categories: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Category'
        }
      ],
      required: true,
      validate: {
        validator: categories => categories.length > 0,
        message: 'At least one category is required'
      }
    },

    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator: images => images.length <= 10,
        message: 'Maximum 10 product images allowed'
      }
    },

    // Price and stock of the product. When the product has variants (see the
    // variants module) these hold the cheapest variant price and the total
    // stock; the variant service keeps them up to date.
    sku: {
      type: String,
      uppercase: true,
      trim: true,
      maxlength: 64,
      default: ''
    },

    pricePaise: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: value => value === null || Number.isInteger(value),
        message: 'Price must be an integer'
      }
    },

    compareAtPricePaise: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: value => value === null || Number.isInteger(value),
        message: 'Compare price must be an integer'
      }
    },

    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger
    },

    trackInventory: {
      type: Boolean,
      default: true
    },

    status: {
      type: String,
      enum: ['draft', 'active', 'archived'],
      default: 'draft',
      required: true
    },

    publishedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

// A seller cannot create duplicate product slugs
productSchema.index(
  { seller: 1, slug: 1 },
  {
    unique: true,
    name: 'uniq_product_seller_slug'
  }
)

// Useful for seller product listings
productSchema.index({
  seller: 1,
  status: 1,
  createdAt: -1
})

// Useful for category product listings
productSchema.index({
  categories: 1,
  status: 1
})

// Public catalogue sorts (newest / price) on active products
productSchema.index({ status: 1, publishedAt: -1, _id: -1 })
productSchema.index({ status: 1, pricePaise: 1, _id: -1 })
productSchema.index({ categories: 1, status: 1, publishedAt: -1 })
productSchema.index({ slug: 1, status: 1 })

const Product = mongoose.model('Product', productSchema)

export default Product
