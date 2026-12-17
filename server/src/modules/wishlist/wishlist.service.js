import Wishlist from "./wishlist.model.js";
import Product from "../product/product.model.js";
import { ApiError } from "../../utils/ApiError.js";

const PRODUCT_FIELDS =
  "title slug images pricePaise compareAtPricePaise status";

/** Builds pagination object for admin wishlist listing. */
const buildWishlistPagination = (page, limit, totalItems) => {
  return {
    currentPage: page,
    limit: limit,
    totalItems: totalItems,
    totalPages: Math.ceil(totalItems / limit),
  };
};

/**
 * Returns all wishlist rows for one user, newest first, with product details populated.
 */
export const getWishlist = async (userId) => {
  const wishlist = await Wishlist.find({ userId: userId })
    .populate("productId", PRODUCT_FIELDS)
    .sort({ createdAt: -1 })
    .lean();

  return wishlist;
};

/**
 * Adds an active product to the wishlist.
 * Upsert with $setOnInsert makes duplicate adds safe (same user + product).
 */
export const addToWishlist = async ({ userId, productId }) => {
  const product = await Product.findOne({
    _id: productId,
    status: "active",
  }).select("_id");

  if (!product) {
    throw new ApiError(404, "Product not found or unavailable");
  }

  await Wishlist.findOneAndUpdate(
    { userId: userId, productId: productId },
    { $setOnInsert: { userId: userId, productId: productId } },
    { upsert: true, new: true, runValidators: true }
  );

  return getWishlist(userId);
};

/** Deletes one user+product pair, then returns refreshed list (may be empty). */
export const removeFromWishlist = async ({ userId, productId }) => {
  await Wishlist.deleteOne({ userId: userId, productId: productId });

  return getWishlist(userId);
};

/** Deletes every wishlist row for the user. */
export const clearWishlist = async (userId) => {
  await Wishlist.deleteMany({ userId: userId });

  return getWishlist(userId);
};

/**
 * Admin: all wishlist entries across users, paginated, with user + product populated.
 */
export const getAllWishlists = async ({ page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;

  const [wishlists, totalItems] = await Promise.all([
    Wishlist.find()
      .populate("userId", "name email")
      .populate("productId", PRODUCT_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Wishlist.countDocuments(),
  ]);

  return {
    wishlists: wishlists,
    pagination: buildWishlistPagination(page, limit, totalItems),
  };
};