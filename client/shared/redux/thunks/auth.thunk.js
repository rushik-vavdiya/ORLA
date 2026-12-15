import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  clearAccessToken,
  clearPersistedAuth,
  getCurrentUser,
  googleLoginUser,
  isSessionEnded,
  loginUser,
  logoutUser,
  persistAuth,
  refreshSession,
  registerUser,
  setAccessToken
} from '../../api/auth.api.js'

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Request failed'

export const registerThunk = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await registerUser(userData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await loginUser(userData)
      const result = response.data.data
      setAccessToken(result.accessToken)
      persistAuth({ accessToken: result.accessToken, user: result.user })
      return result
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

// Same result shape and side effects as loginThunk, for Google sign-in
export const googleLoginThunk = createAsyncThunk(
  'auth/googleLogin',
  async (credential, { rejectWithValue }) => {
    try {
      const response = await googleLoginUser(credential)
      const result = response.data.data
      setAccessToken(result.accessToken)
      persistAuth({ accessToken: result.accessToken, user: result.user })
      return result
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const refreshThunk = createAsyncThunk(
  'auth/refresh',
  async (_, { rejectWithValue }) => {
    try {
      const response = await refreshSession()
      const result = response.data.data
      setAccessToken(result.accessToken)
      persistAuth({ accessToken: result.accessToken, user: result.user })
      return result
    } catch (error) {
      // Only a definitive "your session is invalid" answer from the server
      // logs the user out. A network blip, a timeout, rate limiting or the
      // server restarting must NOT wipe a valid session; the access token and
      // cached user stay put and we try again later (see isSessionEnded).
      if (isSessionEnded(error)) {
        clearAccessToken()
        clearPersistedAuth()
        return rejectWithValue({ reason: 'unauthenticated' })
      }
      return rejectWithValue({ reason: 'network', message: getErrorMessage(error) })
    }
  },
  {
    condition: (_, { getState }) => !getState().auth.refreshing
  }
)

export const logoutThunk = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await logoutUser()
      clearAccessToken()
      clearPersistedAuth()
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)


export const getCurrentUserThunk = createAsyncThunk(
  'auth/getCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getCurrentUser()
      return response.data.data
    }
    catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)