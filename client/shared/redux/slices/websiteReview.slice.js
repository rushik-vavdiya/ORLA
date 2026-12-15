import {
  createSlice
} from '@reduxjs/toolkit'
import {
  getAdminReviewsThunk,
  getReviewsThunk,
  setReviewVisibilityThunk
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












  }
})

export default websiteReviewSlice.reducer
