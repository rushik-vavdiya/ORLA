import { Api } from '../../../app/api.js'

export const getWishlist = () => Api.get('/wishlist')

export const getAllWishlists = (params = {}) =>
  Api.get('/wishlist/admin', { params })

export const addToWishlist = productId =>
  Api.post('/wishlist', { productId })

export const removeFromWishlist = productId =>
  Api.delete(`/wishlist/${productId}`)

export const clearWishlist = () => Api.delete('/wishlist')
