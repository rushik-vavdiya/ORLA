import mongoose from "mongoose";

/** One line inside a user's cart */
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    // Null when the product has no variants — price/stock come from the product row.
    variant: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 99,
    },
  },
  { _id: true }
);

/** One cart per user (unique index on user) */
const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

cartSchema.index(
  { user: 1 },
  {
    unique: true,
    name: "uniq_cart_user",
  }
);

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;