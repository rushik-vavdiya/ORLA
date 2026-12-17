import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  createCheckoutPayment,
  createPaymentForOrder,
  getAdminPaymentOverview,
  listMyPayments,
  listPaidPaymentsForAdmin,
  verifyAndCapturePayment,
  verifyCheckoutAndCreateOrder
} from './payment.service.js'
import { isRazorpayConfigured } from './razorpay.client.js'

export const paymentConfigController = asyncHandler(async (req, res) => {
  return sendResponse(req, res, 200, 'Payment config', {
    razorpayEnabled: isRazorpayConfigured()
  })
})

export const createPaymentController = asyncHandler(async (req, res) => {
  const payment = await createPaymentForOrder({
    userId: req.auth.userId,
    orderId: req.validated.body.orderId
  })

  return sendResponse(req, res, 201, 'Razorpay order created', payment)
})

export const verifyPaymentController = asyncHandler(async (req, res) => {
  const payment = await verifyAndCapturePayment({
    userId: req.auth.userId,
    ...req.validated.body
  })

  return sendResponse(req, res, 200, 'Payment successful', payment)
})

export const checkoutCreateController = asyncHandler(async (req, res) => {
  const payment = await createCheckoutPayment({
    userId: req.auth.userId,
    addressId: req.validated.body.addressId
  })

  return sendResponse(req, res, 201, 'Checkout payment created', payment)
})

export const checkoutVerifyController = asyncHandler(async (req, res) => {
  const result = await verifyCheckoutAndCreateOrder({
    userId: req.auth.userId,
    ...req.validated.body
  })

  return sendResponse(req, res, 201, 'Payment successful — order created', result)
})

export const myPaymentsController = asyncHandler(async (req, res) => {
  const result = await listMyPayments({
    userId: req.auth.userId,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Payment history fetched', result)
})

export const adminPaymentsController = asyncHandler(async (req, res) => {
  const result = await listPaidPaymentsForAdmin(req.validated.query)

  return sendResponse(req, res, 200, 'Successful payments fetched', result)
})

export const adminPaymentOverviewController = asyncHandler(async (req, res) => {
  const result = await getAdminPaymentOverview(req.validated.query)

  return sendResponse(req, res, 200, 'Payment overview fetched', result)
})
