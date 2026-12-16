import mongoose from 'mongoose';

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

    // Slugs from the top category down, like "men/jeans/cotton-jeans"
    path: {
      type: String,
      default: "",
      index: true,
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

    // Cloudinary ids of the two images above, needed to delete the files
    bannerImagePublicId: {
      type: String,
      default: "",
    },
    mainImagePublicId: {
      type: String,
      default: "",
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