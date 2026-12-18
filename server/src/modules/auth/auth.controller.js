import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  loginUser,
  googleLoginUser,
  refreshUserSession,
  logoutUser,
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPasswordWithOtp,
} from "./auth.service.js";
import {
  clearRefreshTokenCookie,
  refreshTokenCookieName,
  setRefreshTokenCookie,
} from "./auth.cookie.js";

/** Prevent browsers/CDNs from caching responses that include tokens. */
const setNoStoreCache = (res) => {
  res.set("Cache-Control", "no-store");
};

/**
 * POST /auth/login — email + password.
 * Sets refresh cookie; body returns accessToken + user.
 */
export const login = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await loginUser(req.validated.body);

  setNoStoreCache(res);
  setRefreshTokenCookie(res, refreshToken);
  sendResponse(req, res, 200, "Login successful", result);
});

/**
 * POST /auth/google — Google ID token (credential).
 * Sets refresh cookie; body returns accessToken + user.
 */
export const googleLogin = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await googleLoginUser(req.validated.body);

  setNoStoreCache(res);
  setRefreshTokenCookie(res, refreshToken);
  sendResponse(req, res, 200, "Login successful", result);
});

/**
 * POST /auth/refresh — reads refresh cookie, rotates session, returns new accessToken.
 */
export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName];

  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  const { refreshToken: rotatedRefreshToken, ...result } =
    await refreshUserSession(refreshToken);

  setNoStoreCache(res);
  setRefreshTokenCookie(res, rotatedRefreshToken);
  sendResponse(req, res, 200, "Token refreshed successfully", result);
});

/**
 * POST /auth/logout — revokes session (if cookie present) and clears cookie.
 */
export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName];

  if (refreshToken) {
    await logoutUser(refreshToken);
  }

  setNoStoreCache(res);
  clearRefreshTokenCookie(res);
  sendResponse(req, res, 200, "Logout successful");
});

/**
 * POST /auth/forgot-password — check email is registered, then email an OTP.
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.validated.body);
  sendResponse(req, res, 200, "OTP sent to your email", result);
});

/**
 * POST /auth/verify-reset-otp — confirm OTP before allowing password change.
 */
export const verifyResetOtp = asyncHandler(async (req, res) => {
  const result = await verifyPasswordResetOtp(req.validated.body);
  sendResponse(req, res, 200, "OTP verified", result);
});

/**
 * POST /auth/reset-password — OTP + new password → update password.
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordWithOtp(req.validated.body);
  sendResponse(req, res, 200, "Password updated successfully", result);
});
