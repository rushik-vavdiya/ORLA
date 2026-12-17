import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
  {
    addressLine1: { type: String, trim: true, maxlength: 200 },
    addressLine2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 100 }
  },
  { _id: false }
)

const deliveryPartnerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Delivery partner owner is required']
    },

    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must contain at least 2 characters'],
      maxlength: [80, 'Full name cannot exceed 80 characters']
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [8, 'Phone number is too short'],
      maxlength: [20, 'Phone number is too long']
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email is too long'],
      default: ''
    },

    vehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'car', 'van'],
      required: true,
      default: 'bike'
    },

    vehicleNumber: {
      type: String,
      trim: true,
      maxlength: [32, 'Vehicle number cannot exceed 32 characters'],
      default: ''
    },

    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters']
    },

    address: {
      type: addressSchema,
      default: undefined
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: ''
    },

    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      required: true
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
      default: ''
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    resubmittedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

deliveryPartnerSchema.index({ user: 1 }, { unique: true, name: 'uniq_delivery_user' })
deliveryPartnerSchema.index(
  { approvalStatus: 1, createdAt: -1 },
  { name: 'idx_delivery_status_created' }
)

const DeliveryPartner = mongoose.model('DeliveryPartner', deliveryPartnerSchema)

export default DeliveryPartner
