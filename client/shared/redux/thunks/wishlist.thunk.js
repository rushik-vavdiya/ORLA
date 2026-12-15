import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  addToWishlist,
  clearWishlist,
  getAllWishlists,
  getWishlist,
  removeFromWishlist
} from '../../api/wishlist.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getWishlistThunk = createAsyncThunk(
  'wishlist/getWishlist',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getWishlist()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().wishlist.loading
  }
)

export const getAllWishlistsThunk = createAsyncThunk(
  'wishlist/getAllWishlists',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await getAllWishlists(params)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const addToWishlistThunk = createAsyncThunk(
  'wishlist/addProduct',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await addToWishlist(productId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const clearWishlistThunk = createAsyncThunk(
  'wishlist/clear',
  async (_, { rejectWithValue }) => {
    try {
      const response = await clearWishlist()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const removeFromWishlistThunk = createAsyncThunk(
  'wishlist/removeProduct',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await removeFromWishlist(productId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
