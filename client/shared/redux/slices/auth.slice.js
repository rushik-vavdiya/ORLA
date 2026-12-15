import { createSlice } from '@reduxjs/toolkit'
import { readPersistedAuth, setAccessToken } from '../../api/client.js'
import {
  googleLoginThunk,
  loginThunk,
  logoutThunk,
  refreshThunk,
  registerThunk,
  getCurrentUserThunk
} from '../thunks/auth.thunk.js'

// Restore the last known session instantly from localStorage so the UI
// never flashes "logged out" on a page refresh. The refreshThunk dispatched
// on app start still runs in the background to rotate/validate the real
// (httpOnly cookie-backed) session and will correct this if it's stale.
const persisted = readPersistedAuth()
if (persisted) setAccessToken(persisted.accessToken)

const initialState = {
  user: persisted?.user ?? null,
  accessToken: persisted?.accessToken ?? null,
  loading: false,
  refreshing: false,
  initialized: Boolean(persisted),
  error: null
}

const authSlice = createSlice({
  name: 'auth',
  initialState,

  reducers: {
    clearAuthState: () => ({
      ...initialState,
      user: null,
      accessToken: null,
      initialized: true
    }),

    clearError: (state) => {
      state.error = null
    }
  },

  extraReducers: (builder) => {
    builder
      .addCase(registerThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(registerThunk.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })

      .addCase(loginThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false
        state.initialized = true
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })

      .addCase(googleLoginThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(googleLoginThunk.fulfilled, (state, action) => {
        state.loading = false
        state.initialized = true
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
      })
      .addCase(googleLoginThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })

      .addCase(refreshThunk.pending, (state) => {
        state.refreshing = true
        state.error = null
      })
      .addCase(refreshThunk.fulfilled, (state, action) => {
        state.refreshing = false
        state.initialized = true
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
      })
      .addCase(refreshThunk.rejected, (state, action) => {
        state.refreshing = false
        state.initialized = true

        if (action.payload?.reason === 'unauthenticated') {
          state.user = null
          state.accessToken = null
          state.error = null
        } else {
          // Network/server hiccup — keep whatever session we already had
          // (freshly logged in, or restored from localStorage) instead of
          // forcing the user out.
          state.error = action.payload?.message || action.error.message
        }
      })

      .addCase(logoutThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.loading = false
        state.initialized = true
        state.user = null
        state.accessToken = null
      })
      .addCase(logoutThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })
      .addCase(getCurrentUserThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(getCurrentUserThunk.fulfilled, (state, action) => {
        state.loading = false
        state.initialized = true
        state.user = action.payload.user
      })
      .addCase(getCurrentUserThunk.rejected, (state, action) => {
        state.loading = false
        state.initialized = true
        state.user = null
        state.accessToken = null
        state.error = action.payload === null
          ? null
          : action.payload || action.error.message
      })
  }
})

export const { clearAuthState, clearError } = authSlice.actions

export default authSlice.reducer
