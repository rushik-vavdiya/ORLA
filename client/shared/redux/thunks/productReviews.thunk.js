import {
  createAsyncThunk
} from '@reduxjs/toolkit'
import {
  createProductReview,
  deleteProductReview,
  getProductReviews,
  updateProductReview
} from '../../api/productReviews.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getProductReviewsThunk = createAsyncThunk(
  'productReviews/getProductReviews',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await getProductReviews(productId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
  {
    // Skip duplicate fetches after a successful load for this product
    condition: (productId, { getState }) => {
      const { fetchedProductId, loading } = getState().productReviews
      if (loading) return false
      if (String(fetchedProductId) === String(productId)) return false
      return Boolean(productId)
    }
  }
)

export const createProductReviewThunk = createAsyncThunk(
  'productReviews/createProductReview',
  async (reviewData, { rejectWithValue }) => {
    try {
      const response = await createProductReview(reviewData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateProductReviewThunk = createAsyncThunk(
  'productReviews/updateProductReview',
  async ({ id, reviewData }, { rejectWithValue }) => {
    try {
      const response = await updateProductReview(id, reviewData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const deleteProductReviewThunk = createAsyncThunk(
  'productReviews/deleteProductReview',
  async (id, { rejectWithValue }) => {
    try {
      await deleteProductReview(id)
      return id
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
