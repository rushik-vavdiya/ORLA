import mongoose from 'mongoose'

const assignmentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },

    orderNumber: {
      type: String,
      required: true,
      trim: true
    },

    // Seller store location — used to match delivery partners (not customer drop)
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      default: null
    },
    sellerStoreName: {
      type: String,
      trim: true,
      default: ''
    },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    cityNorm: { type: String, required: true, trim: true, lowercase: true },
    stateNorm: { type: String, trim: true, lowercase: true, default: '' },
    countryNorm: { type: String, trim: true, lowercase: true, default: '' },

    status: {
      type: String,
      enum: ['open', 'accepted', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'open',
      required: true
    },

    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeliveryPartner',
      default: null
    },

    acceptedAt: {
      type: Date,
      default: null
    },

    deliveredAt: {
      type: Date,
      default: null
    },

    estimatedDeliveryAt: {
      type: Date,
      default: null
    },

    packageCount: {
      type: Number,
      default: 1,
      min: 0
    },

    totalPaise: {
      type: Number,
      default: 0,
      min: 0
    },

    codPaise: {
      type: Number,
      default: 0,
      min: 0
    },

    // Customer drop address (display only — matching uses seller city/state/country)
    shippingAddress: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    items: {
      type: [
        {
          name: String,
          productName: String,
          variant: String,
          quantity: Number
        }
      ],
      default: []
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

assignmentSchema.index({ order: 1 }, { unique: true, name: 'uniq_assignment_order' })
assignmentSchema.index(
  { status: 1, cityNorm: 1, createdAt: -1 },
  { name: 'idx_assignment_open_city' }
)
assignmentSchema.index(
  { status: 1, stateNorm: 1, createdAt: -1 },
  { name: 'idx_assignment_open_state' }
)
assignmentSchema.index(
  { acceptedBy: 1, status: 1, updatedAt: -1 },
  { name: 'idx_assignment_partner' }
)

const DeliveryAssignment = mongoose.model('DeliveryAssignment', assignmentSchema)

export default DeliveryAssignment
