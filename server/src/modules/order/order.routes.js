import { Router } from 'express'

import {
  authenticate,
  authorizeRoles
} from '../../middlewares/auth.middleware.js'
import { requireApprovedSeller } from '../../middlewares/seller.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'

import {
  adminOrderOverviewSchema,
  createOrderSchema,
  getMyOrdersSchema,
  sellerOrdersQuerySchema,
  orderIdSchema
} from './order.validation.js'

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
  processOrderBySellerController
} from './order.controller.js'

const router = Router()

router.use(authenticate)

router.post(
  '/',
  validate(createOrderSchema, 'body'),
  createOrderController
)

router.get(
  '/',
  validate(getMyOrdersSchema, 'query'),
  getMyOrdersController
)

router.get(
  '/admin',
  authorizeRoles('admin'),
  validate(getMyOrdersSchema, 'query'),
  getAllOrdersController
)

router.get(
  '/admin/overview',
  authorizeRoles('admin'),
  validate(adminOrderOverviewSchema, 'query'),
  getAdminOrderOverviewController
)

router.get(
  '/seller',
  requireApprovedSeller,
  validate(sellerOrdersQuerySchema, 'query'),
  getOrdersBySellerController
)

router.get(
  '/seller/:orderId',
  requireApprovedSeller,
  validate(orderIdSchema, 'params'),
  getOrderByIdForSellerController
)

router.patch(
  '/seller/:orderId/confirm',
  requireApprovedSeller,
  validate(orderIdSchema, 'params'),
  confirmOrderBySellerController
)

router.patch(
  '/seller/:orderId/process',
  requireApprovedSeller,
  validate(orderIdSchema, 'params'),
  processOrderBySellerController
)

router.get(
  '/:orderId',
  validate(orderIdSchema, 'params'),
  getOrderByIdController
)

router.patch(
  '/:orderId/cancel',
  validate(orderIdSchema, 'params'),
  cancelOrderController
)

export default router
