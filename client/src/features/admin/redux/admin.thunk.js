import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  blockAdminUser,
  getAdminDashboardStats,
  getAdminUsers,
  unblockAdminUser
} from './admin.api.js'
import { getSellers } from '../../seller/redux/seller.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getAdminUsersThunk = createAsyncThunk(
  'admin/getUsers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await getAdminUsers(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getAdminDashboardStatsThunk = createAsyncThunk(
  'admin/getDashboardStats',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await getAdminDashboardStats(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const blockAdminUserThunk = createAsyncThunk(
  'admin/blockUser',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await blockAdminUser(userId)
      return response.data.data.user
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const unblockAdminUserThunk = createAsyncThunk(
  'admin/unblockUser',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await unblockAdminUser(userId)
      return response.data.data.user
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

const MAX_PAGES = 30

// Reads a list newest first and stops once a page goes back past the start date
const loadCreatedInRange = async (loadPage, listName, { startDate, endDate }) => {
  const found = []

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { pagination, ...lists } = (
      await loadPage({ page, limit: 100, sortBy: 'createdAt', order: 'desc' })
    ).data.data
    const list = lists[listName]

    for (const item of list) {
      const day = item.createdAt.slice(0, 10)
      if (day >= startDate && day <= endDate) found.push(item)
    }

    const oldest = list.at(-1)
    if (!pagination.hasNextPage || !oldest || oldest.createdAt.slice(0, 10) < startDate) break
  }

  return found
}

// Users who registered and sellers who applied between two dates
export const getSignupStatsThunk = createAsyncThunk(
  'admin/getSignupStats',
  async (range, { rejectWithValue }) => {
    try {
      const [users, sellers] = await Promise.all([
        loadCreatedInRange(getAdminUsers, 'users', range),
        loadCreatedInRange(getSellers, 'sellers', range)
      ])

      return {
        range,
        users: users.map(({ createdAt, role }) => ({ createdAt, role })),
        sellers: sellers.map(({ createdAt, approvalStatus }) => ({ createdAt, approvalStatus }))
      }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)


// The period before the selected one, used for the up and down arrows
export const getPreviousDashboardStatsThunk = createAsyncThunk(
  'admin/getPreviousDashboardStats',
  async (params, { rejectWithValue }) => {
    try {
      const response = await getAdminDashboardStats(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
