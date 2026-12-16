import {
  createAsyncThunk
} from '@reduxjs/toolkit'
import {
  applyForSeller,
  approveSeller,
  getMySellerDashboard,
  getMySellerProfile,
  getSellerDashboardStats,
  getSellers,
  rejectSeller,
  suspendSeller
} from '../../api/seller.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const applyForSellerThunk = createAsyncThunk(
  'seller/applyForSeller',
  async (sellerData, { rejectWithValue }) => {
    try {
      const response = await applyForSeller(sellerData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getMySellerProfileThunk = createAsyncThunk(
  'seller/getMySellerProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMySellerProfile()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getMySellerDashboardThunk = createAsyncThunk(
  'seller/getMySellerDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMySellerDashboard()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getSellersThunk = createAsyncThunk(
  'seller/getSellers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await getSellers(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const approveSellerThunk = createAsyncThunk(
  'seller/approveSeller',
  async (sellerId, { rejectWithValue }) => {
    try {
      const response = await approveSeller(sellerId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const rejectSellerThunk = createAsyncThunk(
  'seller/rejectSeller',
  async ({ sellerId, reason }, { rejectWithValue }) => {
    try {
      const response = await rejectSeller(sellerId, reason)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const suspendSellerThunk = createAsyncThunk(
  'seller/suspendSeller',
  async (sellerId, { rejectWithValue }) => {
    try {
      const response = await suspendSeller(sellerId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getSellerDashboardStatsThunk = createAsyncThunk(
  'seller/getSellerDashboardStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSellerDashboardStats()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
