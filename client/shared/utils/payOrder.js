import {
  createCheckoutPayment,
  createRazorpayPayment,
  verifyCheckoutPayment,
  verifyRazorpayPayment
} from '../api/payment.api.js'
import { openRazorpayCheckout } from './razorpayCheckout.js'

// Checkout page: pay online first → server creates the order after success
export const payCheckoutWithRazorpay = async (addressId, { name, email } = {}) => {
  const created = await createCheckoutPayment(addressId)
  const session = created.data.data

  const result = await openRazorpayCheckout({
    keyId: session.keyId,
    razorpayOrderId: session.razorpayOrderId,
    amountPaise: session.amountPaise,
    currency: session.currency,
    orderNumber: 'ORLA checkout',
    customerName: name,
    customerEmail: email
  })

  const verified = await verifyCheckoutPayment({
    addressId: session.addressId,
    ...result
  })

  return verified.data.data
}

// Pay an existing unpaid order (legacy / order detail)
export const payOrderWithRazorpay = async (orderId, { name, email } = {}) => {
  const created = await createRazorpayPayment(orderId)
  const session = created.data.data

  const result = await openRazorpayCheckout({
    keyId: session.keyId,
    razorpayOrderId: session.razorpayOrderId,
    amountPaise: session.amountPaise,
    currency: session.currency,
    orderNumber: session.orderNumber,
    customerName: name,
    customerEmail: email
  })

  const verified = await verifyRazorpayPayment({
    orderId: session.orderId,
    ...result
  })

  return verified.data.data
}
