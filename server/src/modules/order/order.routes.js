import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";
import { requireApprovedSeller } from "../../middlewares/seller.middleware.js";
import { requireApprovedDelivery } from "../../middlewares/delivery.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  adminOrderOverviewSchema,
  createOrderSchema,
  getMyOrdersSchema,
  sellerOrdersQuerySchema,
  cancelSellerOrderSchema,
  orderIdSchema,
  orderNumberSchema,
} from "./order.validation.js";
import {
  createOrderController,
  getAllOrdersController,
  getAdminOrderOverviewController,
  getMyOrdersController,
  getOrderByIdController,
  cancelOrderController,
  getOrdersBySellerController,
  getOrderByIdForSellerController,
  confirmOrderBySellerController,
  processOrderBySellerController,
  cancelOrderBySellerController,
  downloadLabelController,
  getOrderForDeliveryController,
  startDeliveryController,
  shipDeliveryController,
  findOrderByNumberController,
  completeDeliveryController,
} from "./order.controller.js";

const router = Router();

// All order routes need a signed-in user
router.use(authenticate);

// ----- Customer -----
router.post("/", validate(createOrderSchema, "body"), createOrderController);

router.get("/", validate(getMyOrdersSchema, "query"), getMyOrdersController);

// ----- Admin -----
router.get(
  "/admin",
  authorizeRoles("admin"),
  validate(getMyOrdersSchema, "query"),
  getAllOrdersController
);

router.get(
  "/admin/overview",
  authorizeRoles("admin"),
  validate(adminOrderOverviewSchema, "query"),
  getAdminOrderOverviewController
);

// ----- Seller -----
router.get(
  "/seller",
  requireApprovedSeller,
  validate(sellerOrdersQuerySchema, "query"),
  getOrdersBySellerController
);

router.get(
  "/seller/:orderId",
  requireApprovedSeller,
  validate(orderIdSchema, "params"),
  getOrderByIdForSellerController
);

router.patch(
  "/seller/:orderId/confirm",
  requireApprovedSeller,
  validate(orderIdSchema, "params"),
  confirmOrderBySellerController
);

router.patch(
  "/seller/:orderId/process",
  requireApprovedSeller,
  validate(orderIdSchema, "params"),
  processOrderBySellerController
);

router.get(
  "/seller/:orderId/label",
  requireApprovedSeller,
  validate(orderIdSchema, "params"),
  downloadLabelController
);

router.patch(
  "/seller/:orderId/cancel",
  requireApprovedSeller,
  validate(orderIdSchema, "params"),
  validate(cancelSellerOrderSchema, "body"),
  cancelOrderBySellerController
);

// ----- Delivery partner (scan / advance) -----
router.get(
  "/delivery/:orderId",
  requireApprovedDelivery,
  validate(orderIdSchema, "params"),
  getOrderForDeliveryController
);

router.get(
  "/delivery/number/:orderNumber",
  requireApprovedDelivery,
  validate(orderNumberSchema, "params"),
  findOrderByNumberController
);

router.patch(
  "/delivery/:orderId/shipped",
  requireApprovedDelivery,
  validate(orderIdSchema, "params"),
  shipDeliveryController
);

router.patch(
  "/delivery/:orderId/out-for-delivery",
  requireApprovedDelivery,
  validate(orderIdSchema, "params"),
  startDeliveryController
);

router.patch(
  "/delivery/:orderId/delivered",
  requireApprovedDelivery,
  validate(orderIdSchema, "params"),
  completeDeliveryController
);

// ----- Customer detail / cancel (keep AFTER /admin /seller /delivery) -----
router.get(
  "/:orderId",
  validate(orderIdSchema, "params"),
  getOrderByIdController
);

router.patch(
  "/:orderId/cancel",
  validate(orderIdSchema, "params"),
  cancelOrderController
);

export default router;
