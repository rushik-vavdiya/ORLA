import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import {
  createCheckoutPayment,
  createPaymentForOrder,
  getAdminPaymentOverview,
  listMyPayments,
  listPaidPaymentsForAdmin,
  verifyAndCapturePayment,
  verifyCheckoutAndCreateOrder,
} from "./payment.service.js";
import { isRazorpayConfigured } from "./razorpay.client.js";

/** GET /payments/config */
export const paymentConfigController = asyncHandler(async (req, res) => {
  return sendResponse(req, res, 200, "Payment config", {
    razorpayEnabled: isRazorpayConfigured(),
  });
});

/** POST /payments/create — pay an existing order */
export const createPaymentController = asyncHandler(async (req, res) => {
  const payment = await createPaymentForOrder({
    userId: req.auth.userId,
    orderId: req.validated.body.orderId,
  });

  return sendResponse(req, res, 201, "Razorpay order created", payment);
});

/** POST /payments/verify */
export const verifyPaymentController = asyncHandler(async (req, res) => {
  const payment = await verifyAndCapturePayment({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  return sendResponse(req, res, 200, "Payment successful", payment);
});

/** POST /payments/checkout/create — cart total before ORLA order exists */
export const checkoutCreateController = asyncHandler(async (req, res) => {
  const payment = await createCheckoutPayment({
    userId: req.auth.userId,
    addressId: req.validated.body.addressId,
  });

  return sendResponse(req, res, 201, "Checkout payment created", payment);
});

/** POST /payments/checkout/verify — verify then create order */
export const checkoutVerifyController = asyncHandler(async (req, res) => {
  const result = await verifyCheckoutAndCreateOrder({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  return sendResponse(
    req,
    res,
    201,
    "Payment successful — order created",
    result
  );
});

/** GET /payments/me */
export const myPaymentsController = asyncHandler(async (req, res) => {
  const result = await listMyPayments({
    userId: req.auth.userId,
    ...req.validated.query,
  });

  return sendResponse(req, res, 200, "Payment history fetched", result);
});

/** GET /payments/admin */
export const adminPaymentsController = asyncHandler(async (req, res) => {
  const result = await listPaidPaymentsForAdmin(req.validated.query);

  return sendResponse(req, res, 200, "Successful payments fetched", result);
});

/** GET /payments/admin/overview */
export const adminPaymentOverviewController = asyncHandler(async (req, res) => {
  const result = await getAdminPaymentOverview(req.validated.query);

  return sendResponse(req, res, 200, "Payment overview fetched", result);
});
