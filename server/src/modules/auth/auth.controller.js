import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  loginUser,
  googleLoginUser,
  refreshUserSession,
  logoutUser,
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPasswordWithOtp
} from './auth.service.js'
import {
  clearRefreshTokenCookie,
  refreshTokenCookieName,
  setRefreshTokenCookie
} from './auth.cookie.js'

const setNoStoreCache = res => {
  res.set('Cache-Control', 'no-store')
}

export const login = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await loginUser(req.validated.body)

  setNoStoreCache(res)
  setRefreshTokenCookie(res, refreshToken)
  sendResponse(req, res, 200, 'Login successful', result)
})

export const googleLogin = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await googleLoginUser(req.validated.body)

  setNoStoreCache(res)
  setRefreshTokenCookie(res, refreshToken)
  sendResponse(req, res, 200, 'Login successful', result)
})

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName]

  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is required')
  }

  const { refreshToken: rotatedRefreshToken, ...result } =
    await refreshUserSession(refreshToken)

  setNoStoreCache(res)
  setRefreshTokenCookie(res, rotatedRefreshToken)
  sendResponse(req, res, 200, 'Token refreshed successfully', result)
})

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName]

  if (refreshToken) {
    await logoutUser(refreshToken)
  }

  setNoStoreCache(res)
  clearRefreshTokenCookie(res)
  sendResponse(req, res, 200, 'Logout successful')
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.validated.body)
  sendResponse(req, res, 200, 'OTP sent to your email', result)
})

export const verifyResetOtp = asyncHandler(async (req, res) => {
  const result = await verifyPasswordResetOtp(req.validated.body)
  sendResponse(req, res, 200, 'OTP verified', result)
})

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordWithOtp(req.validated.body)
  sendResponse(req, res, 200, 'Password updated successfully', result)
})
