import mongoose from 'mongoose';

const categoryImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },

    publicId: {
      type: String,
      required: true,
    },

    altText: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    position: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    _id: true,
  }
);

const categorySchema = new mongoose.Schema(
  {
    userId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
},
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    slug: {
      type: String,
      required: [true, "Category slug is required"],
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Invalid category slug",
      ],
      unique: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },

    bannerImage: {
      type: String,
      trim: true,
      default: "",
    },
    mainImage: {
      type: String,
      trim: true,
      default: "",
    },

    images: {
      type: [categoryImageSchema],
      default: [],
      validate: {
        validator: images => images.length <= 10,
        message: "Maximum 10 category images allowed",
      },
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      required: true,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Find child categories efficiently
categorySchema.index({
  parent: 1,
  status: 1,
});

const Category = mongoose.model(
  "Category",
  categorySchema
);

export default Category;