import mongoose from "mongoose";

/**
 * One saved product per user.
 * Unique index on (userId, productId) stops duplicate heart-clicks.
 */
const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

wishlistSchema.index(
  { userId: 1, productId: 1 },
  {
    unique: true,
    name: "uniq_wishlist_user_product",
  }
);

const Wishlist = mongoose.model("Wishlist", wishlistSchema);

export default Wishlist;