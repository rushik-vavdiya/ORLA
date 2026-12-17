import { Api } from './client.js'

export const getPaymentConfig = () => Api.get('/payments/config')

// Online checkout: pay first, then the server creates the order
export const createCheckoutPayment = addressId =>
  Api.post('/payments/checkout/create', { addressId })

export const verifyCheckoutPayment = payload =>
  Api.post('/payments/checkout/verify', payload)

export const createRazorpayPayment = orderId =>
  Api.post('/payments/create', { orderId })

export const verifyRazorpayPayment = payload =>
  Api.post('/payments/verify', payload)

export const getMyPayments = (params = {}) =>
  Api.get('/payments/me', { params })

export const getAdminPayments = (params = {}) =>
  Api.get('/payments/admin', { params })

export const getAdminPaymentOverview = (params = {}) =>
  Api.get('/payments/admin/overview', { params })
