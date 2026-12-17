import mongoose from 'mongoose'

// One Razorpay attempt for an ORLA order (transaction history row)
const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    // Filled after online checkout succeeds (order is created after payment)
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true
    },

    orderNumber: {
      type: String,
      trim: true,
      default: ''
    },

    // Delivery address chosen on the checkout page (used until the order exists)
    addressId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Address',
      default: null
    },

    provider: {
      type: String,
      enum: ['razorpay'],
      default: 'razorpay',
      required: true
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1
    },

    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true
    },

    // created = Razorpay order opened; paid = money received; failed = abandoned/failed
    status: {
      type: String,
      enum: ['created', 'paid', 'failed'],
      default: 'created',
      index: true
    },

    razorpayOrderId: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },

    razorpayPaymentId: {
      type: String,
      trim: true,
      default: null
    },

    razorpaySignature: {
      type: String,
      trim: true,
      default: null
    },

    // card / upi / netbanking / wallet — filled after success when available
    method: {
      type: String,
      trim: true,
      default: ''
    },

    paidAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

paymentSchema.index({ user: 1, createdAt: -1 }, { name: 'idx_payments_user_created' })
paymentSchema.index(
  { status: 1, paidAt: -1 },
  { name: 'idx_payments_status_paidAt' }
)

const Payment = mongoose.model('Payment', paymentSchema)

export default Payment
