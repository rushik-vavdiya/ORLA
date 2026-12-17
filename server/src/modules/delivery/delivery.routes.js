import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/auth.middleware.js";
import { requireApprovedDelivery } from "../../middlewares/delivery.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  acceptAssignmentController,
  apply,
  approve,
  getAssignmentController,
  getDeliveryByIdController,
  getDeliveryPartnersController,
  getDeliveryStatsController,
  getDeliveryWorkspace,
  getMyDeliveryProfile,
  listAvailableAssignmentsController,
  listMyAssignmentsController,
  reject,
  suspend,
} from "./delivery.controller.js";
import {
  applyForDeliverySchema,
  assignmentIdSchema,
  deliveryIdSchema,
  getDeliveryPartnersQuerySchema,
  myAssignmentsQuerySchema,
  rejectDeliverySchema,
} from "./delivery.validation.js";

const router = Router();

router.post(
  "/apply",
  authenticate,
  validate(applyForDeliverySchema),
  apply
);

router.get("/me", authenticate, getMyDeliveryProfile);

router.get(
  "/workspace",
  authenticate,
  requireApprovedDelivery,
  getDeliveryWorkspace
);

router.get(
  "/assignments/available",
  authenticate,
  requireApprovedDelivery,
  listAvailableAssignmentsController
);

router.get(
  "/assignments/mine",
  authenticate,
  requireApprovedDelivery,
  validate(myAssignmentsQuerySchema, "query"),
  listMyAssignmentsController
);

router.get(
  "/assignments/:assignmentId",
  authenticate,
  requireApprovedDelivery,
  validate(assignmentIdSchema, "params"),
  getAssignmentController
);

router.post(
  "/assignments/:assignmentId/accept",
  authenticate,
  requireApprovedDelivery,
  validate(assignmentIdSchema, "params"),
  acceptAssignmentController
);

router.get(
  "/admin",
  authenticate,
  authorizeRoles("admin"),
  validate(getDeliveryPartnersQuerySchema, "query"),
  getDeliveryPartnersController
);

router.get(
  "/admin/stats",
  authenticate,
  authorizeRoles("admin"),
  getDeliveryStatsController
);

router.patch(
  "/admin/:deliveryId/approve",
  authenticate,
  authorizeRoles("admin"),
  validate(deliveryIdSchema, "params"),
  approve
);

router.patch(
  "/admin/:deliveryId/reject",
  authenticate,
  authorizeRoles("admin"),
  validate(deliveryIdSchema, "params"),
  validate(rejectDeliverySchema),
  reject
);

router.patch(
  "/admin/:deliveryId/suspend",
  authenticate,
  authorizeRoles("admin"),
  validate(deliveryIdSchema, "params"),
  suspend
);

// Keep after /admin/stats so "stats" is not parsed as deliveryId
router.get(
  "/admin/:deliveryId",
  authenticate,
  authorizeRoles("admin"),
  validate(deliveryIdSchema, "params"),
  getDeliveryByIdController
);

export default router;
