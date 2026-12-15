import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  applyForSeller,
  approveSeller,
  getMySellerProfile,
  getPendingSellers,
  getSellerDashboardStats,
  getSellerWorkspace,
  getSellers,
  rejectSeller,
  suspendSeller,
  updateSellerLogo,
  updateSellerProfileImage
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

export const getSellerWorkspaceThunk = createAsyncThunk(
  'seller/getSellerWorkspace',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSellerWorkspace()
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

export const getPendingSellersThunk = createAsyncThunk(
  'seller/getPendingSellers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getPendingSellers()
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
  async (sellerId, { rejectWithValue }) => {
    try {
      const response = await rejectSeller(sellerId)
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

export const updateSellerLogoThunk = createAsyncThunk(
  'seller/updateSellerLogo',
  async (file, { rejectWithValue }) => {
    try {
      const response = await updateSellerLogo(file)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateSellerProfileImageThunk = createAsyncThunk(
  'seller/updateSellerProfileImage',
  async (file, { rejectWithValue }) => {
    try {
      const response = await updateSellerProfileImage(file)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)