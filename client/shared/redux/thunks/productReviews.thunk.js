import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  createProductReview,
  deleteProductReview,
  getProductReviewById,
  getProductReviews,
  getUserProductReviews,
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
  }
)

export const getUserProductReviewsThunk = createAsyncThunk(
  'productReviews/getUserProductReviews',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getUserProductReviews()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getProductReviewByIdThunk = createAsyncThunk(
  'productReviews/getProductReviewById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await getProductReviewById(id)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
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
