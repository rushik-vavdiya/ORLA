import {
  createAsyncThunk
} from '@reduxjs/toolkit'
import {
  clearAccessToken,
  clearPersistedAuth,
  getAccessToken,
  isSessionEnded,
  loginUser,
  logoutUser,
  persistAuth,
  refreshSession,
  registerUser,
  removeProfilePhoto,
  setAccessToken,
  updateProfileDetails,
  updateProfilePhoto,
  verifyEmail
} from '../../api/auth.api.js'
import { accessTokenNeedsRefresh, readPersistedAuth } from '../../api/client.js'

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Request failed'

// Extra error info for the auth popup (e.g. code "EMAIL_NOT_VERIFIED",
// field errors). Sent in action.meta.details; state.error stays a string.
const errorDetails = (error) => ({
  details: {
    code: error.response?.data?.code,
    errors: error.response?.data?.errors,
    offline: !error.response && Boolean(error.request)
  }
})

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
      return rejectWithValue(getErrorMessage(error), errorDetails(error))
    }
  }
)

// Email code from sign-up: a correct code logs the user in (same result
// shape and side effects as loginThunk)
export const verifyEmailThunk = createAsyncThunk(
  'auth/verifyEmail',
  async (body, { rejectWithValue }) => {
    try {
      const response = await verifyEmail(body)
      const result = response.data.data
      setAccessToken(result.accessToken)
      persistAuth({ accessToken: result.accessToken, user: result.user })
      return result
    } catch (error) {
      return rejectWithValue(getErrorMessage(error), errorDetails(error))
    }
  }
)

export const refreshThunk = createAsyncThunk(
  'auth/refresh',
  async (arg, { rejectWithValue, getState }) => {
    const force = Boolean(arg?.force)

    try {
      // Access token still fresh: keep the current login and do not rotate
      // the refresh cookie (avoids multi-tab "reuse" logouts on every reload).
      // Pass { force: true } after a role change (e.g. delivery approved).
      if (!force && !accessTokenNeedsRefresh(getAccessToken())) {
        const state = getState().auth
        const persisted = readPersistedAuth()

        return {
          accessToken: state.accessToken || persisted?.accessToken,
          user: state.user || persisted?.user
        }
      }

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

// Keeps the cached login in step with the new photo so it survives a reload
const savePhoto = (response, getState) => {
  const user = response.data.data.user
  persistAuth({ accessToken: getState().auth.accessToken, user: { ...getState().auth.user, avatar: user.avatar } })
  return user
}

export const updateProfileDetailsThunk = createAsyncThunk(
  'auth/updateProfileDetails',
  async (details, { rejectWithValue, getState }) => {
    try {
      const response = await updateProfileDetails(details)
      const user = response.data.data.user
      persistAuth({
        accessToken: getState().auth.accessToken,
        user: { ...getState().auth.user, ...user }
      })
      return user
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.errors?.[0]?.message || getErrorMessage(error)
      )
    }
  }
)

export const updateProfilePhotoThunk = createAsyncThunk(
  'auth/updateProfilePhoto',
  async (file, { rejectWithValue, getState }) => {
    try {
      const formData = new FormData()
      formData.append('photo', file)
      return savePhoto(await updateProfilePhoto(formData), getState)
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const removeProfilePhotoThunk = createAsyncThunk(
  'auth/removeProfilePhoto',
  async (_, { rejectWithValue, getState }) => {
    try {
      return savePhoto(await removeProfilePhoto(), getState)
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
