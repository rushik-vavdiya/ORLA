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

// Auth starter endpoints. Sign-up sends FormData (optional "avatar" photo)
export const registerUser = (formData) =>
  Api.post('/auth/register', formData, multipartConfig)

export const verifyEmail = ({ email, otp }) =>
  Api.post('/auth/verify-email', { email, otp })

export const resendVerification = (email) =>
  Api.post('/auth/resend-verification', { email })

export const loginUser = (userData) =>
  Api.post('/auth/login', userData)

export const refreshSession = () => refreshAccessToken()

export const logoutUser = () => Api.post('/auth/logout')

export const logoutAllDevices = () => Api.post('/auth/logout-all')

// Devices that are logged in to this account
export const getSessions = () => Api.get('/auth/sessions')

export const revokeSession = (id) => Api.delete(`/auth/sessions/${id}`)

export const forgotPassword = (email) =>
  Api.post('/auth/forgot-password', { email })

export const resetPassword = ({ email, otp, password }) =>
  Api.post('/auth/reset-password', { email, otp, password })

// Keeps this device logged in and returns a new access token
export const changePassword = ({ currentPassword, newPassword }) =>
  Api.post('/auth/change-password', { currentPassword, newPassword })

export const updateProfileDetails = (details) =>
  Api.patch('/users/me', details)

// Add or change the profile photo (form field "photo"), or remove it
export const updateProfilePhoto = (formData) =>
  Api.patch('/users/me/photo', formData, multipartConfig)

export const removeProfilePhoto = () => Api.delete('/users/me/photo')
