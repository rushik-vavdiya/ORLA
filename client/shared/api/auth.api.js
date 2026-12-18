import {
  Api,
  accessTokenNeedsRefresh,
  clearAccessToken,
  clearPersistedAuth,
  getAccessToken,
  isSessionEnded,
  multipartConfig,
  persistAuth,
  readPersistedAuth,
  refreshAccessToken,
  setAccessToken
} from './client.js'

export {
  accessTokenNeedsRefresh,
  clearAccessToken,
  clearPersistedAuth,
  getAccessToken,
  isSessionEnded,
  persistAuth,
  readPersistedAuth,
  setAccessToken
}

export const registerUser = (userData) =>
  Api.post('/users/register', userData)

export const loginUser = (userData) =>
  Api.post('/auth/login', userData)

export const googleLoginUser = (credential) =>
  Api.post('/auth/google', { credential })

export const refreshSession = () => refreshAccessToken()

export const logoutUser = () => Api.post('/auth/logout')

export const forgotPassword = (email) =>
  Api.post('/auth/forgot-password', { email })

export const verifyResetOtp = ({ email, otp }) =>
  Api.post('/auth/verify-reset-otp', { email, otp })

export const resetPassword = ({ email, otp, password, confirmPassword }) =>
  Api.post('/auth/reset-password', { email, otp, password, confirmPassword })

export const changePassword = (passwords) =>
  Api.patch('/users/me/password', passwords)

export const updateProfileDetails = (details) =>
  Api.patch('/users/me', details)

// Add or change the profile photo (form field "photo"), or remove it
export const updateProfilePhoto = (formData) =>
  Api.patch('/users/me/photo', formData, multipartConfig)

export const removeProfilePhoto = () => Api.delete('/users/me/photo')
