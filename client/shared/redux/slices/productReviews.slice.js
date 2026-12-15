import { createSlice } from '@reduxjs/toolkit'
import {
  createProductReviewThunk,
  deleteProductReviewThunk,
  getProductReviewByIdThunk,
  getProductReviewsThunk,
  getUserProductReviewsThunk,
  updateProductReviewThunk
} from '../thunks/productReviews.thunk.js'

const initialState = {
  productReviews: [],
  userReviews: [],
  review: null,
  selectedProductId: null,
  loading: false,
  error: null
}

const getReviewId = review => review?._id ?? review?.id

const upsertReview = (reviews, updatedReview) => {
  const reviewId = getReviewId(updatedReview)
  const index = reviews.findIndex(review => getReviewId(review) === reviewId)

  if (index === -1) reviews.unshift(updatedReview)
  else reviews[index] = updatedReview
}

const updateExistingReview = (reviews, updatedReview) => {
  const index = reviews.findIndex(
    review => getReviewId(review) === getReviewId(updatedReview)
  )

  if (index !== -1) reviews[index] = updatedReview
}

const productReviewsSlice = createSlice({
  name: 'productReviews',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getProductReviewsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getProductReviewsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.productReviews = action.payload
        state.selectedProductId = action.meta.arg
      })
      .addCase(getProductReviewsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getUserProductReviewsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getUserProductReviewsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.userReviews = action.payload
      })
      .addCase(getUserProductReviewsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getProductReviewByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getProductReviewByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.review = action.payload
      })
      .addCase(getProductReviewByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createProductReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createProductReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        if (String(state.selectedProductId) === String(action.payload.productId)) {
          upsertReview(state.productReviews, action.payload)
        }
        upsertReview(state.userReviews, action.payload)
        state.review = action.payload
      })
      .addCase(createProductReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateProductReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateProductReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        updateExistingReview(state.productReviews, action.payload)
        updateExistingReview(state.userReviews, action.payload)
        state.review = action.payload
      })
      .addCase(updateProductReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteProductReviewThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteProductReviewThunk.fulfilled, (state, action) => {
        state.loading = false
        state.productReviews = state.productReviews.filter(
          review => getReviewId(review) !== action.payload
        )
        state.userReviews = state.userReviews.filter(
          review => getReviewId(review) !== action.payload
        )

        if (getReviewId(state.review) === action.payload) {
          state.review = null
        }
      })
      .addCase(deleteProductReviewThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default productReviewsSlice.reducer
