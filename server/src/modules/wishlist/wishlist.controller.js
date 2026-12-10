import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  addToWishlist,
  clearWishlist,
  getAllWishlists,
  getWishlist,
  removeFromWishlist
} from './wishlist.service.js'

export const getAllWishlistsController = asyncHandler(async (req, res) => {
  const result = await getAllWishlists(req.validated.query)
  return sendResponse(req, res, 200, 'Wishlists fetched successfully', result)
})

export const getWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await getWishlist(req.auth.userId)
  return sendResponse(req, res, 200, 'Wishlist fetched successfully', wishlist)
})

export const clearWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await clearWishlist(req.auth.userId)
  return sendResponse(req, res, 200, 'Wishlist cleared successfully', wishlist)
})

export const addToWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await addToWishlist({
    userId: req.auth.userId,
    productId: req.validated.body.productId
  })

  return sendResponse(req, res, 200, 'Product added to wishlist', wishlist)
})

export const removeFromWishlistController = asyncHandler(async (req, res) => {
  const wishlist = await removeFromWishlist({
    userId: req.auth.userId,
    productId: req.validated.params.productId
  })

  return sendResponse(req, res, 200, 'Product removed from wishlist', wishlist)
})
