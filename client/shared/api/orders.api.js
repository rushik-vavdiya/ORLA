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

export const getSellerOrder = orderId =>
  Api.get(`/orders/seller/${orderId}`)

// The label comes back as a PDF file, not as JSON
export const getSellerOrderLabel = orderId =>
  Api.get(`/orders/seller/${orderId}/label`, { responseType: 'blob' })

export const cancelSellerOrder = (orderId, reason) =>
  Api.patch(`/orders/seller/${orderId}/cancel`, { reason })

export const confirmSellerOrder = orderId =>
  Api.patch(`/orders/seller/${orderId}/confirm`)

export const processSellerOrder = orderId =>
  Api.patch(`/orders/seller/${orderId}/process`)

// Delivery partner — scan label / update delivery status
export const getDeliveryOrder = orderId =>
  Api.get(`/orders/delivery/${orderId}`)

// The label's barcode holds the order number; this gives the order's id
export const findDeliveryOrderByNumber = orderNumber =>
  Api.get(`/orders/delivery/number/${encodeURIComponent(orderNumber)}`)

export const shipDeliveryOrder = orderId =>
  Api.patch(`/orders/delivery/${orderId}/shipped`)

export const startDeliveryOrder = orderId =>
  Api.patch(`/orders/delivery/${orderId}/out-for-delivery`)

export const completeDeliveryOrder = orderId =>
  Api.patch(`/orders/delivery/${orderId}/delivered`)
