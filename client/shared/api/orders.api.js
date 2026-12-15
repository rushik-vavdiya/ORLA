import { Api } from './client.js'

export const createOrder = orderData => Api.post('/orders', orderData)

export const getMyOrders = (params = {}) =>
  Api.get('/orders', { params })

export const getOrderById = orderId =>
  Api.get(`/orders/${orderId}`)

export const cancelOrder = orderId =>
  Api.patch(`/orders/${orderId}/cancel`)

export const getSellerOrders = (params = {}) =>
  Api.get('/orders/seller', { params })

export const confirmSellerOrder = orderId =>
  Api.patch(`/orders/seller/${orderId}/confirm`)

export const processSellerOrder = orderId =>
  Api.patch(`/orders/seller/${orderId}/process`)
