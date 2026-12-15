import { Api } from './client.js'

export const getWishlist = () => Api.get('/wishlist')

export const addToWishlist = productId =>
  Api.post('/wishlist', { productId })

export const removeFromWishlist = productId =>
  Api.delete(`/wishlist/${productId}`)

export const clearWishlist = () => Api.delete('/wishlist')
