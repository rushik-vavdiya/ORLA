import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  cancelOrder,
  confirmSellerOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  getSellerOrderById,
  getSellerOrders,
  processSellerOrder
} from '../../api/orders.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

const createRequestThunk = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      const response = await request(arg)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  })

export const createOrderThunk = createRequestThunk(
  'orders/create',
  orderData => createOrder(orderData)
)

export const getMyOrdersThunk = createRequestThunk(
  'orders/getMine',
  params => getMyOrders(params)
)

export const getAllOrdersThunk = createRequestThunk(
  'orders/getAll',
  params => getAllOrders(params)
)

export const getOrderByIdThunk = createRequestThunk(
  'orders/getById',
  orderId => getOrderById(orderId)
)

export const cancelOrderThunk = createRequestThunk(
  'orders/cancel',
  orderId => cancelOrder(orderId)
)

export const getSellerOrdersThunk = createRequestThunk(
  'orders/getSellerOrders',
  params => getSellerOrders(params)
)

export const getSellerOrderByIdThunk = createRequestThunk(
  'orders/getSellerOrderById',
  orderId => getSellerOrderById(orderId)
)

export const confirmSellerOrderThunk = createRequestThunk(
  'orders/confirmSellerOrder',
  orderId => confirmSellerOrder(orderId)
)

export const processSellerOrderThunk = createRequestThunk(
  'orders/processSellerOrder',
  orderId => processSellerOrder(orderId)
)