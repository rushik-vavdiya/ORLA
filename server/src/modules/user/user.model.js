import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must contain at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters']
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email is too long'],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address'
      ]
    },

    // Google accounts have no password, so it is only required without a googleId
    password: {
      type: String,
      required: [
        function () {
          return !this.googleId
        },
        'Password is required'
      ],
      minlength: [8, 'Password must contain at least 8 characters'],
      maxlength: [128, 'Password is too long'],
      select: false
    },

    googleId: {
      type: String,
      trim: true,
      select: false
    },

    role: {
      type: String,
      enum: {
        values: ['customer', 'seller', 'admin', 'delivery'],
        message: 'Invalid user role'
      },
      default: 'customer',
      required: true
    },

    // Profile photo. Photos uploaded in the app live on Cloudinary (publicId set);
    // a photo that only has a url is an outside image and is never deleted there.
    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }
    },

    status: {
      type: String,
      enum: ['active', 'blocked'],
      default: 'active',
      required: true
    }
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

// Unique email index
userSchema.index({ email: 1 }, { unique: true, name: 'uniq_users_email' })

// One account per Google ID (users without a Google ID are ignored)
userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: { googleId: { $type: 'string' } },
    name: 'uniq_users_google_id'
  }
)

// Virtual relationship with Seller
userSchema.virtual('sellerProfile', {
  ref: 'Seller',
  localField: '_id',
  foreignField: 'user',
  justOne: true
})

// Instance method
userSchema.methods.isActive = function () {
  return this.status === 'active'
}

// Static method
userSchema.statics.findByEmail = function (email) {
  return this.findOne({
    email: email.trim().toLowerCase()
  })
}

const User = mongoose.model('User', userSchema)

export default User
