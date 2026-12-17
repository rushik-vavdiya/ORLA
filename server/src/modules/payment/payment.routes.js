import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  adminPaymentOverviewController,
  adminPaymentsController,
  checkoutCreateController,
  checkoutVerifyController,
  createPaymentController,
  myPaymentsController,
  paymentConfigController,
  verifyPaymentController,
} from "./payment.controller.js";
import {
  adminPaymentOverviewSchema,
  checkoutCreateSchema,
  checkoutVerifySchema,
  createPaymentSchema,
  paymentListQuerySchema,
  verifyPaymentSchema,
} from "./payment.validation.js";

const router = Router();

// Anyone signed in can see if Razorpay keys are configured
router.get("/config", authenticate, paymentConfigController);

router.post(
  "/checkout/create",
  authenticate,
  validate(checkoutCreateSchema),
  checkoutCreateController
);

router.post(
  "/checkout/verify",
  authenticate,
  validate(checkoutVerifySchema),
  checkoutVerifyController
);

router.post(
  "/create",
  authenticate,
  validate(createPaymentSchema),
  createPaymentController
);

router.post(
  "/verify",
  authenticate,
  validate(verifyPaymentSchema),
  verifyPaymentController
);

router.get(
  "/me",
  authenticate,
  validate(paymentListQuerySchema, "query"),
  myPaymentsController
);

router.get(
  "/admin/overview",
  authenticate,
  authorizeRoles("admin"),
  validate(adminPaymentOverviewSchema, "query"),
  adminPaymentOverviewController
);

router.get(
  "/admin",
  authenticate,
  authorizeRoles("admin"),
  validate(paymentListQuerySchema, "query"),
  adminPaymentsController
);

export default router;
