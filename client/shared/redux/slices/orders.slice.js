import { createSlice } from '@reduxjs/toolkit'
import {
  cancelOrderThunk,
  confirmSellerOrderThunk,
  createOrderThunk,
  getAllOrdersThunk,
  getMyOrdersThunk,
  getOrderByIdThunk,
  getSellerOrderByIdThunk,
  getSellerOrdersThunk,
  processSellerOrderThunk
} from '../thunks/orders.thunk.js'

const initialState = {
  orders: [],
  order: null,
  pagination: null,
  loading: false,
  error: null
}

const getOrderId = order => order?._id ?? order?.id

const updateOrder = (state, order) => {
  const orderId = getOrderId(order)
  const index = state.orders.findIndex(item => getOrderId(item) === orderId)

  if (index === -1) {
    state.orders.unshift(order)
  } else {
    state.orders[index] = order
  }

  if (getOrderId(state.order) === orderId) {
    state.order = order
  }
}

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(createOrderThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createOrderThunk.fulfilled, (state, action) => {
        state.loading = false
        state.order = action.payload
        state.orders.unshift(action.payload)
      })
      .addCase(createOrderThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getMyOrdersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getMyOrdersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.orders = action.payload.orders
        state.pagination = action.payload.pagination
      })
      .addCase(getMyOrdersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getAllOrdersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getAllOrdersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.orders = action.payload.orders
        state.pagination = action.payload.pagination
      })
      .addCase(getAllOrdersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getOrderByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getOrderByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.order = action.payload
      })
      .addCase(getOrderByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(cancelOrderThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(cancelOrderThunk.fulfilled, (state, action) => {
        state.loading = false
        updateOrder(state, action.payload)
      })
      .addCase(cancelOrderThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerOrdersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerOrdersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.orders = action.payload.orders
        state.pagination = action.payload.pagination
      })
      .addCase(getSellerOrdersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerOrderByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerOrderByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.order = action.payload
      })
      .addCase(getSellerOrderByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(confirmSellerOrderThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(confirmSellerOrderThunk.fulfilled, (state, action) => {
        state.loading = false
        updateOrder(state, action.payload)
      })
      .addCase(confirmSellerOrderThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(processSellerOrderThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(processSellerOrderThunk.fulfilled, (state, action) => {
        state.loading = false
        updateOrder(state, action.payload)
      })
      .addCase(processSellerOrderThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default ordersSlice.reducer