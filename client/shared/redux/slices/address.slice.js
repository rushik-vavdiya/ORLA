import { createSlice, isAnyOf } from '@reduxjs/toolkit'
import {
  createAddressThunk,
  deleteAddressThunk,
  getAddressesThunk,
  updateAddressThunk
} from '../thunks/address.thunk.js'
import {
  verifyEmailThunk,
  loginThunk,
  logoutThunk,
  refreshThunk
} from '../thunks/auth.thunk.js'

const initialState = {
  items: [],
  loading: false,
  error: null
}

const requests = [
  getAddressesThunk,
  createAddressThunk,
  updateAddressThunk,
  deleteAddressThunk
]

const addressSlice = createSlice({
  name: 'address',
  initialState,
  reducers: {
    clearAddressError: state => {
      state.error = null
    }
  },
  extraReducers: builder => {
    builder
      .addMatcher(isAnyOf(...requests.map(thunk => thunk.pending)), state => {
        state.loading = true
        state.error = null
      })
      .addMatcher(isAnyOf(...requests.map(thunk => thunk.fulfilled)), (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addMatcher(isAnyOf(...requests.map(thunk => thunk.rejected)), (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })
      // Addresses are private: never keep them when the user changes or leaves
      .addMatcher(
        isAnyOf(loginThunk.fulfilled, verifyEmailThunk.fulfilled, logoutThunk.fulfilled),
        () => initialState
      )
      .addMatcher(refreshThunk.rejected, (state, action) =>
        action.payload?.reason === 'unauthenticated' ? initialState : state
      )
  }
})

export const { clearAddressError } = addressSlice.actions

export default addressSlice.reducer
