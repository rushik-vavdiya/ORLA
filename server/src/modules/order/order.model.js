import mongoose from 'mongoose'



// Product information saved inside an order
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true
    },

    // Empty when a product without variants was bought
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    productName: {
      type: String,
      required: true,
      trim: true
    },

    sku: {
      type: String,
      required: true
    },

    name: {
      type: String,
      trim: true,
      maxlength: 100
    },

    pricePaise: {
      type: Number,
      required: true,
      min: 1
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    lineTotalPaise: {
      type: Number,
      required: true,
      min: 1
    },
    sellerStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'pending'
    },
    // Why and when the store cancelled this item
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 300
    },
    cancelledAt: {
      type: Date
    },
    trackInventory: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  { _id: true }
)

// Delivery address snapshot
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true
    },

    phone: {
      type: String,
      required: true
    },

    addressLine1: {
      type: String,
      required: true
    },

    addressLine2: {
      type: String,
      default: ''
    },

    city: {
      type: String,
      required: true
    },

    state: {
      type: String,
      required: true
    },

    postalCode: {
      type: String,
      required: true
    },

    country: {
      type: String,
      required: true
    }
  },
  { _id: false }
)

// Main order schema
const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: items => items.length > 0,
        message: 'Order must contain at least one item'
      }
    },

    shippingAddress: {
      type: shippingAddressSchema,
      required: true
    },

    subtotalPaise: {
      type: Number,
      required: true,
      min: 0
    },

    shippingFeePaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    // Order placed date + fixed delivery window (currently 7 days)
    estimatedDeliveryAt: {
      type: Date
    },

    totalPaise: {
      type: Number,
      required: true,
      min: 1
    },

    orderStatus: {
      type: String,
      enum: [
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'out_for_delivery',
        'delivered',
        'cancelled',
        'returned'
      ],
      default: 'pending'
    },

    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },

    // How the customer chose to pay at checkout
    paymentMethod: {
      type: String,
      enum: ['cod', 'razorpay'],
      default: 'cod'
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

orderSchema.index(
  { user: 1, createdAt: -1 },
  { name: 'idx_orders_user_created' }
)

orderSchema.index(
  { orderStatus: 1, createdAt: -1 },
  { name: 'idx_orders_status_created' }
)

const Order = mongoose.model('Order', orderSchema)

export default Order
