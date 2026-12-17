import Razorpay from 'razorpay'
import { createHmac } from 'node:crypto'
import { env } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'

let client = null

// True when both Razorpay keys are present in .env
export const isRazorpayConfigured = () =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)

export const requireRazorpay = () => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env'
    )
  }
}

// One shared SDK instance for the whole server
export const getRazorpay = () => {
  requireRazorpay()

  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET
    })
  }

  return client
}

export const getRazorpayKeyId = () => {
  requireRazorpay()
  return env.RAZORPAY_KEY_ID
}

// Razorpay checkout signature check: orderId|paymentId
export const verifyPaymentSignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  requireRazorpay()

  const expected = createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex')

  return expected === razorpaySignature
}
