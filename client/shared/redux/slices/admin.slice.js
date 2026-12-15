import { createSlice } from '@reduxjs/toolkit'
import {
  blockAdminUserThunk,
  getAdminDashboardStatsThunk,
  getAdminUsersThunk,
  getPreviousDashboardStatsThunk,
  getSignupStatsThunk,
  unblockAdminUserThunk
} from '../thunks/admin.thunk.js'

const initialState = {
  users: [],
  pagination: null,
  dashboardStats: null,
  dashboardStatsLoading: false,
  dashboardStatsError: null,
  previousStats: null, // stats of the period before the selected one
  signups: null, // { users, sellers } created in the selected period
  signupsLoading: false,
  signupsError: null,
  loading: false,
  error: null
}

const getUserId = user => user?._id ?? user?.id

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getPreviousDashboardStatsThunk.fulfilled, (state, action) => {
        state.previousStats = action.payload
      })
      .addCase(getSignupStatsThunk.pending, state => {
        state.signupsLoading = true
        state.signupsError = null
      })
      .addCase(getSignupStatsThunk.fulfilled, (state, action) => {
        state.signupsLoading = false
        state.signups = action.payload
      })
      .addCase(getSignupStatsThunk.rejected, (state, action) => {
        state.signupsLoading = false
        state.signupsError = action.payload
      })
      .addCase(getAdminDashboardStatsThunk.pending, state => {
        state.dashboardStatsLoading = true
        state.dashboardStatsError = null
      })
      .addCase(getAdminDashboardStatsThunk.fulfilled, (state, action) => {
        state.dashboardStatsLoading = false
        state.dashboardStats = action.payload
      })
      .addCase(getAdminDashboardStatsThunk.rejected, (state, action) => {
        state.dashboardStatsLoading = false
        state.dashboardStatsError = action.payload
      })
      .addCase(getAdminUsersThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getAdminUsersThunk.fulfilled, (state, action) => {
        state.loading = false
        state.users = action.payload.users
        state.pagination = action.payload.pagination
      })
      .addCase(getAdminUsersThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(blockAdminUserThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(blockAdminUserThunk.fulfilled, (state, action) => {
        state.loading = false
        const index = state.users.findIndex(
          user => getUserId(user) === getUserId(action.payload)
        )

        if (index !== -1) {
          state.users[index] = action.payload
        }
      })
      .addCase(blockAdminUserThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(unblockAdminUserThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(unblockAdminUserThunk.fulfilled, (state, action) => {
        state.loading = false
        const index = state.users.findIndex(
          user => getUserId(user) === getUserId(action.payload)
        )

        if (index !== -1) {
          state.users[index] = action.payload
        }
      })
      .addCase(unblockAdminUserThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default adminSlice.reducer