import { createSlice } from '@reduxjs/toolkit'
import {
  approveDeliveryThunk,
  getDeliveryPartnersThunk,
  getDeliveryStatsThunk,
  rejectDeliveryThunk,
  suspendDeliveryThunk
} from '../thunks/delivery.thunk.js'

const initialState = {
  partners: [],
  pagination: null,
  loading: false,
  error: null,
  dashboardStats: null
}

const replacePartner = (list, partner) =>
  list.map(item => (item._id === partner._id ? { ...item, ...partner } : item))

const deliverySlice = createSlice({
  name: 'delivery',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getDeliveryPartnersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getDeliveryPartnersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.partners = action.payload.partners || []
        state.pagination = action.payload.pagination || null
      })
      .addCase(getDeliveryPartnersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })
      .addCase(getDeliveryStatsThunk.fulfilled, (state, action) => {
        state.dashboardStats = action.payload
      })
      .addCase(approveDeliveryThunk.fulfilled, (state, action) => {
        const partner = action.payload.delivery
        if (partner) state.partners = replacePartner(state.partners, partner)
      })
      .addCase(rejectDeliveryThunk.fulfilled, (state, action) => {
        const partner = action.payload.delivery
        if (partner) state.partners = replacePartner(state.partners, partner)
      })
      .addCase(suspendDeliveryThunk.fulfilled, (state, action) => {
        const partner = action.payload.delivery
        if (partner) state.partners = replacePartner(state.partners, partner)
      })
  }
})

export const selectPendingDeliveryCount = state =>
  state.delivery.dashboardStats?.approvalStatistics?.find(item => item._id === 'pending')
    ?.total ?? 0

export default deliverySlice.reducer
