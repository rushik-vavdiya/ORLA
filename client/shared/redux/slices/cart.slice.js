import { createSlice, isAnyOf } from '@reduxjs/toolkit'
import {
  addToCartThunk,
  clearCartThunk,
  getCartThunk,
  mergeGuestCartThunk,
  removeCartItemThunk,
  updateCartItemThunk
} from '../thunks/cart.thunk.js'
import {
  googleLoginThunk,
  loginThunk,
  logoutThunk,
  refreshThunk
} from '../thunks/auth.thunk.js'

const initialState = {
  items: [],
  subtotalPaise: 0,
  totalItems: 0,
  loading: false,
  error: null
}

const setCart = (state, cart) => {
  state.items = cart.items
  state.subtotalPaise = cart.subtotalPaise
  state.totalItems = cart.totalItems
}

const resetCart = state => {
  state.items = []
  state.subtotalPaise = 0
  state.totalItems = 0
  state.loading = false
  state.error = null
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    replaceCart(state, action) {
      setCart(state, action.payload)
      state.loading = false
      state.error = null
    }
  },
  extraReducers: builder => {
    builder
      .addCase(getCartThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getCartThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(getCartThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(addToCartThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(addToCartThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(addToCartThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateCartItemThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateCartItemThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(updateCartItemThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(removeCartItemThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(removeCartItemThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(removeCartItemThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(clearCartThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(clearCartThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(clearCartThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(mergeGuestCartThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(mergeGuestCartThunk.fulfilled, (state, action) => {
        state.loading = false
        setCart(state, action.payload)
      })
      .addCase(mergeGuestCartThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(logoutThunk.fulfilled, state => {
        resetCart(state)
      })
      .addCase(refreshThunk.rejected, (state, action) => {
        if (action.payload?.reason === 'unauthenticated') resetCart(state)
      })
      // addMatcher must come after every addCase
      .addMatcher(
        isAnyOf(loginThunk.fulfilled, googleLoginThunk.fulfilled),
        state => {
          resetCart(state)
        }
      )
  }
})

export const { replaceCart } = cartSlice.actions
export default cartSlice.reducer
