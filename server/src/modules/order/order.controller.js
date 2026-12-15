import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'

import {
  createOrder,
  getAllOrders,
  getAdminOrderOverview,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getOrdersBySeller,
  getOrderByIdForSeller,
  confirmOrderBySeller,
  processOrderBySeller
} from './order.service.js'

export const getAllOrdersController = asyncHandler(async (req, res) => {
  const result = await getAllOrders(req.validated.query)

  return sendResponse(req, res, 200, 'All orders fetched successfully', result)
})

export const createOrderController = asyncHandler(async (req, res) => {
  const order = await createOrder({
    userId: req.auth.userId,
    ...req.validated.body
  })

  return sendResponse(req, res, 201, 'Order created successfully', order)
})

export const getMyOrdersController = asyncHandler(async (req, res) => {
  const result = await getMyOrders({
    userId: req.auth.userId,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Orders fetched successfully', result)
})

export const getOrderByIdController = asyncHandler(async (req, res) => {
  const order = await getOrderById({
    userId: req.auth.userId,
    orderId: req.validated.params.orderId
  })

  return sendResponse(req, res, 200, 'Order fetched successfully', order)
})

export const cancelOrderController = asyncHandler(async (req, res) => {
  const order = await cancelOrder({
    userId: req.auth.userId,
    orderId: req.validated.params.orderId
  })

  return sendResponse(req, res, 200, 'Order cancelled successfully', order)
})

export const getOrdersBySellerController = asyncHandler(async (req, res) => {
  const result = await getOrdersBySeller({
    sellerid: req.seller._id,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Seller orders fetched successfully', result)
})

export const getOrderByIdForSellerController = asyncHandler(async (req, res) => {
  const order = await getOrderByIdForSeller({
    sellerid: req.seller._id,
    orderid: req.validated.params.orderId
  })

  return sendResponse(req, res, 200, 'Seller order fetched successfully', order)
})

export const confirmOrderBySellerController = asyncHandler(async (req, res) => {
  const order = await confirmOrderBySeller({
    sellerid: req.seller._id,
    orderid: req.validated.params.orderId
  })

  return sendResponse(req, res, 200, 'Order confirmed successfully', order)
})

export const processOrderBySellerController = asyncHandler(async (req, res) => {
  const order = await processOrderBySeller({
    sellerid: req.seller._id,
    orderid: req.validated.params.orderId
  })

  return sendResponse(req, res, 200, 'Order processing started successfully', order)
})

export const getAdminOrderOverviewController = asyncHandler(async (req, res) => {
  const result = await getAdminOrderOverview(req.validated.query)

  return sendResponse(req, res, 200, 'Order overview fetched successfully', result)
})
