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
  processOrderBySeller,
  downloadLabel,
  cancelOrderBySeller,
  getOrderForDelivery,
  advanceOrderByDelivery,
  findOrderIdByNumber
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

export const downloadLabelController = asyncHandler(async (req, res) => {
  const { fileName, pdf } = await downloadLabel({
    sellerid: req.seller._id,
    orderid: req.validated.params.orderId
  })

  return res.attachment(fileName).send(pdf)
})

export const cancelOrderBySellerController = asyncHandler(async (req, res) => {
  const order = await cancelOrderBySeller({
    sellerid: req.seller._id,
    orderid: req.validated.params.orderId,
    reason: req.validated.body.reason
  })

  return sendResponse(req, res, 200, 'Order cancelled successfully', order)
})

export const getOrderForDeliveryController = asyncHandler(async (req, res) => {
  const order = await getOrderForDelivery(req.validated.params.orderId, req.deliveryPartner)

  return sendResponse(req, res, 200, 'Delivery order fetched successfully', order)
})

export const findOrderByNumberController = asyncHandler(async (req, res) => {
  const orderId = await findOrderIdByNumber(req.validated.params.orderNumber)
  return sendResponse(req, res, 200, 'Order found', { orderId })
})

export const shipDeliveryController = asyncHandler(async (req, res) => {
  const order = await advanceOrderByDelivery({
    orderId: req.validated.params.orderId,
    nextStatus: 'shipped',
    partner: req.deliveryPartner
  })

  return sendResponse(req, res, 200, 'Order marked as shipped', order)
})

export const startDeliveryController = asyncHandler(async (req, res) => {
  const order = await advanceOrderByDelivery({
    orderId: req.validated.params.orderId,
    nextStatus: 'out_for_delivery',
    partner: req.deliveryPartner
  })

  return sendResponse(req, res, 200, 'Order is out for delivery', order)
})

export const completeDeliveryController = asyncHandler(async (req, res) => {
  const order = await advanceOrderByDelivery({
    orderId: req.validated.params.orderId,
    nextStatus: 'delivered',
    partner: req.deliveryPartner
  })

  return sendResponse(req, res, 200, 'Order marked as delivered', order)
})
