import Wishlist from './wishlist.model.js'
import Product from '../product/product.model.js'
import { ApiError } from '../../utils/ApiError.js'

// Product fields shown in a wishlist
const PRODUCT_FIELDS = 'title slug images pricePaise compareAtPricePaise status'

export const getWishlist = async userId => {
  const wishlist = await Wishlist.find({ userId: userId })
    .populate('productId', PRODUCT_FIELDS) // adds the product details
    .sort({ createdAt: -1 })
    .lean()

  return wishlist
}

export const addToWishlist = async ({ userId, productId }) => {
  const product = await Product.findOne({ _id: productId, status: 'active' }).select('_id')

  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable')
  }

  // upsert: add it only if it is not already in the wishlist
  await Wishlist.findOneAndUpdate(
    { userId: userId, productId: productId },
    { $setOnInsert: { userId: userId, productId: productId } },
    { upsert: true, new: true, runValidators: true }
  )

  return getWishlist(userId)
}

export const removeFromWishlist = async ({ userId, productId }) => {
  await Wishlist.deleteOne({ userId: userId, productId: productId })

  return getWishlist(userId)
}

export const clearWishlist = async userId => {
  await Wishlist.deleteMany({ userId: userId })

  return getWishlist(userId)
}

// Admin: everyone's wishlist items, one page at a time
export const getAllWishlists = async ({ page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit

  // Get the page and the total count at the same time
  const [wishlists, totalItems] = await Promise.all([
    Wishlist.find()
      .populate('userId', 'name email')
      .populate('productId', PRODUCT_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Wishlist.countDocuments()
  ])

  return {
    wishlists: wishlists,
    pagination: {
      currentPage: page,
      limit: limit,
      totalItems: totalItems,
      totalPages: Math.ceil(totalItems / limit)
    }
  }
}
