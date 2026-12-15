import { createSlice } from '@reduxjs/toolkit'
import {
  createReviewThunk,
  deleteReviewThunk,
  getAdminReviewsThunk,
  getReviewByIdThunk,
  getReviewsThunk,
  setReviewVisibilityThunk,
  updateReviewThunk
} from '../thunks/websiteReview.thunk.js'

const initialState = {
  reviews: [],
  adminReviews: [], // admin list, includes hidden reviews (kept apart from the website list)
  review: null,
  loading: false,
  error: null
}

const getReviewId = review => review?._id || review?.id

const websiteReviewSlice = createSlice({
  name: 'websiteReview',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getReviewsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getReviewsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.reviews = action.payload
      })
      .addCase(getReviewsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getAdminReviewsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getAdminReviewsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.adminReviews = action.payload
      })
      .addCase(getAdminReviewsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(setReviewVisibilityThunk.pending, state => {
        state.error = null
      })
      .addCase(setReviewVisibilityThunk.fulfilled, (state, action) => {
        const index = state.adminReviews.findIndex(
          review => getReviewId(review) === getReviewId(action.payload)
        )

        if (index !== -1) state.adminReviews[index] = action.payload
      })
      .addCase(setReviewVisibilityThunk.rejected, (state, action) => {
        state.error = action.payload
      })
      .addCase(getReviewByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getReviewByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.review = action.payload
      })
      .addCase(getReviewByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        state.reviews.unshift(action.payload)
      })
      .addCase(createReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        const index = state.reviews.findIndex(
          review => getReviewId(review) === getReviewId(action.payload)
        )

        if (index !== -1) {
          state.reviews[index] = action.payload
        }

        state.review = action.payload
      })
      .addCase(updateReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        state.reviews = state.reviews.filter(
          review => getReviewId(review) !== action.payload
        )

        if (getReviewId(state.review) === action.payload) {
          state.review = null
        }
      })
      .addCase(deleteReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default websiteReviewSlice.reducer
