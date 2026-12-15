import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  createReview,
  deleteReview,
  getAdminReviews,
  getReviewById,
  getReviews,
  setReviewVisibility,
  updateReview
} from '../../api/websiteReview.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getReviewsThunk = createAsyncThunk(
  'websiteReview/getReviews',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getReviews()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getReviewByIdThunk = createAsyncThunk(
  'websiteReview/getReviewById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await getReviewById(id)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const createReviewThunk = createAsyncThunk(
  'websiteReview/createReview',
  async (reviewData, { rejectWithValue }) => {
    try {
      const response = await createReview(reviewData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateReviewThunk = createAsyncThunk(
  'websiteReview/updateReview',
  async ({ id, reviewData }, { rejectWithValue }) => {
    try {
      const response = await updateReview(id, reviewData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const deleteReviewThunk = createAsyncThunk(
  'websiteReview/deleteReview',
  async (id, { rejectWithValue }) => {
    try {
      await deleteReview(id)
      return id
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)


// Admin: every review, hidden ones too
export const getAdminReviewsThunk = createAsyncThunk(
  'websiteReview/getAdminReviews',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getAdminReviews()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

// Admin: show or hide a review on the website
export const setReviewVisibilityThunk = createAsyncThunk(
  'websiteReview/setReviewVisibility',
  async ({ id, isHidden }, { rejectWithValue }) => {
    try {
      const response = await setReviewVisibility(id, isHidden)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
