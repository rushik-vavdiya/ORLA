import { createSlice } from '@reduxjs/toolkit'
import {
  addToWishlistThunk,
  clearWishlistThunk,
  getWishlistThunk,
  removeFromWishlistThunk
} from '../thunks/wishlist.thunk.js'
import {
  loginThunk,
  logoutThunk,
  refreshThunk
} from '../thunks/auth.thunk.js'

const initialState = {
  items: [],
  loading: false,
  error: null,
  allWishlists: [],
  allWishlistsPagination: null,
  allWishlistsLoading: false,
  allWishlistsError: null
}

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getWishlistThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getWishlistThunk.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(getWishlistThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })



      .addCase(addToWishlistThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(addToWishlistThunk.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(addToWishlistThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(clearWishlistThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(clearWishlistThunk.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(clearWishlistThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(removeFromWishlistThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(removeFromWishlistThunk.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(removeFromWishlistThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(loginThunk.fulfilled, state => {
        state.items = []
        state.error = null
        state.allWishlists = []
        state.allWishlistsPagination = null
        state.allWishlistsLoading = false
        state.allWishlistsError = null
      })
      .addCase(logoutThunk.fulfilled, state => {
        state.items = []
        state.error = null
        state.allWishlists = []
        state.allWishlistsPagination = null
        state.allWishlistsLoading = false
        state.allWishlistsError = null
      })
      .addCase(refreshThunk.rejected, (state, action) => {
        if (action.payload?.reason === 'unauthenticated') {
          state.items = []
          state.error = null
          state.allWishlists = []
          state.allWishlistsPagination = null
          state.allWishlistsLoading = false
          state.allWishlistsError = null
        }
      })
  }
})

export default wishlistSlice.reducer
