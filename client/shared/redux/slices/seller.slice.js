import { createSlice } from '@reduxjs/toolkit'
import {
  applyForSellerThunk,
  approveSellerThunk,
  getMySellerProfileThunk,
  getPendingSellersThunk,
  getSellerDashboardStatsThunk,
  getSellerWorkspaceThunk,
  getSellersThunk,
  rejectSellerThunk,
  suspendSellerThunk,
  updateSellerLogoThunk,
  updateSellerProfileImageThunk
} from '../thunks/seller.thunk.js'

const initialState = {
  seller: null,
  sellers: [],
  pendingSellers: [],
  pagination: null,
  dashboardStats: null,
  loading: false,
  error: null
}

// Number of seller applications waiting for approval (used for the admin badges)
export const selectPendingSellerCount = state =>
  state.seller.dashboardStats?.approvalStatistics.find(item => item._id === 'pending')?.total ?? 0

const getSellerId = seller => String(seller?._id ?? seller?.id ?? '')

// A seller moved from one status to another, so keep the status counts right
const moveStatusCount = (state, from, to) => {
  const stats = state.dashboardStats?.approvalStatistics
  if (!stats) return

  const fromItem = stats.find(item => item._id === from)
  if (fromItem && fromItem.total > 0) fromItem.total -= 1

  const toItem = stats.find(item => item._id === to)
  if (toItem) toItem.total += 1
  else stats.push({ _id: to, total: 1 })
}

const updateSellerLists = (state, seller) => {
  const sellerId = getSellerId(seller)
  if (!sellerId) return

  const sellerIndex = state.sellers.findIndex(
    item => getSellerId(item) === sellerId
  )

  if (sellerIndex !== -1) {
    // The update response has the owner as an id only, so keep the loaded name and email
    const owner = state.sellers[sellerIndex].user
    state.sellers[sellerIndex] = { ...seller, user: owner }
  }

  const pendingIndex = state.pendingSellers.findIndex(
    item => getSellerId(item) === sellerId
  )

  if (seller.approvalStatus === 'pending') {
    if (pendingIndex !== -1) {
      state.pendingSellers[pendingIndex] = seller
    }
  } else if (pendingIndex !== -1) {
    state.pendingSellers.splice(pendingIndex, 1)
  }
}

const sellerSlice = createSlice({
  name: 'seller',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(applyForSellerThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(applyForSellerThunk.fulfilled, (state, action) => {
        state.loading = false
        state.seller = action.payload.seller
      })
      .addCase(applyForSellerThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getMySellerProfileThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getMySellerProfileThunk.fulfilled, (state, action) => {
        state.loading = false
        state.seller = action.payload.seller
      })
      .addCase(getMySellerProfileThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerWorkspaceThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerWorkspaceThunk.fulfilled, (state, action) => {
        state.loading = false
        state.seller = action.payload.seller
      })
      .addCase(getSellerWorkspaceThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.sellers = action.payload.sellers
        state.pagination = action.payload.pagination
      })
      .addCase(getSellersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getPendingSellersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getPendingSellersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.pendingSellers = action.payload.sellers
      })
      .addCase(getPendingSellersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(approveSellerThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(approveSellerThunk.fulfilled, (state, action) => {
        state.loading = false
        updateSellerLists(state, action.payload.seller)
        moveStatusCount(state, 'pending', 'approved')
      })
      .addCase(approveSellerThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(rejectSellerThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(rejectSellerThunk.fulfilled, (state, action) => {
        state.loading = false
        updateSellerLists(state, action.payload.seller)
        moveStatusCount(state, 'pending', 'rejected')
      })
      .addCase(rejectSellerThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(suspendSellerThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(suspendSellerThunk.fulfilled, (state, action) => {
        state.loading = false
        updateSellerLists(state, action.payload.seller)
        moveStatusCount(state, 'approved', 'suspended')
      })
      .addCase(suspendSellerThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerDashboardStatsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerDashboardStatsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.dashboardStats = action.payload
      })
      .addCase(getSellerDashboardStatsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateSellerLogoThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateSellerLogoThunk.fulfilled, (state, action) => {
        state.loading = false
        if (state.seller) {
          state.seller.logo = action.payload.logo
        }
      })
      .addCase(updateSellerLogoThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateSellerProfileImageThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateSellerProfileImageThunk.fulfilled, (state, action) => {
        state.loading = false
        if (state.seller) {
          state.seller.profileImage = action.payload.profileImage
        }
      })
      .addCase(updateSellerProfileImageThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default sellerSlice.reducer