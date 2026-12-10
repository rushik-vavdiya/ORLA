import { Api } from '../../../app/api.js'

export const getCart = () => Api.get('/cart')

export const addToCart = item => Api.post('/cart/items', item)

export const updateCartItem = (itemId, quantity) =>
  Api.patch(`/cart/items/${itemId}`, { quantity })

export const removeCartItem = itemId =>
  Api.delete(`/cart/items/${itemId}`)

export const clearCart = () => Api.delete('/cart')