import Wishlist from './wishlist.model.js'
import Product from '../product/product.model.js'
import { ApiError } from '../../utils/ApiError.js'

export const getWishlist = userId =>
  Wishlist.find({ userId })
    .populate('productId', 'title slug images pricePaise compareAtPricePaise status')
    .sort({ createdAt: -1 })
    .lean()

export const addToWishlist = async ({ userId, productId }) => {
  const product = await Product.findOne({
    _id: productId,
    status: 'active'
  }).select('_id')

  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable')
  }

  await Wishlist.findOneAndUpdate(
    { userId, productId },
    { $setOnInsert: { userId, productId } },
    { upsert: true, new: true, runValidators: true }
  )

  return getWishlist(userId)
}

export const removeFromWishlist = async ({ userId, productId }) => {
  await Wishlist.deleteOne({ userId, productId })
  return getWishlist(userId)
}



export const clearWishlist = async userId => {
  await Wishlist.deleteMany({ userId })
  return getWishlist(userId)
}


export const getAllWishlists = async ({ page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit
  const [wishlists, totalItems] = await Promise.all([
    Wishlist.find()
      .populate('userId', 'name email')
      .populate('productId', 'title slug images pricePaise compareAtPricePaise status')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Wishlist.countDocuments()
  ])

  return {
    wishlists,
    pagination: {
      currentPage: page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit)
    }
  }
}

