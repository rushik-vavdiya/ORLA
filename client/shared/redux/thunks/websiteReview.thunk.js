import {
  createAsyncThunk
} from '@reduxjs/toolkit'
import {
  getAdminReviews,
  getReviews,
  setReviewVisibility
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
