import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  applyForDelivery,
  approveDelivery,
  getDeliveryPartners,
  getDeliveryStats,
  getMyDeliveryProfile,
  rejectDelivery,
  suspendDelivery
} from '../../api/delivery.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const applyForDeliveryThunk = createAsyncThunk(
  'delivery/applyForDelivery',
  async (data, { rejectWithValue }) => {
    try {
      const response = await applyForDelivery(data)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getMyDeliveryProfileThunk = createAsyncThunk(
  'delivery/getMyDeliveryProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMyDeliveryProfile()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getDeliveryPartnersThunk = createAsyncThunk(
  'delivery/getDeliveryPartners',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await getDeliveryPartners(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getDeliveryStatsThunk = createAsyncThunk(
  'delivery/getDeliveryStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getDeliveryStats()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const approveDeliveryThunk = createAsyncThunk(
  'delivery/approveDelivery',
  async (deliveryId, { rejectWithValue }) => {
    try {
      const response = await approveDelivery(deliveryId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const rejectDeliveryThunk = createAsyncThunk(
  'delivery/rejectDelivery',
  async ({ deliveryId, reason }, { rejectWithValue }) => {
    try {
      const response = await rejectDelivery(deliveryId, reason)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const suspendDeliveryThunk = createAsyncThunk(
  'delivery/suspendDelivery',
  async (deliveryId, { rejectWithValue }) => {
    try {
      const response = await suspendDelivery(deliveryId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
