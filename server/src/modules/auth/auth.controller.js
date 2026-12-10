
import { asyncHandler } from "../../utils/asyncHandler.js";

import {
  loginUser,
  googleLoginUser,
  refreshUserSession,
  logoutUser,
} from "./auth.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  clearRefreshTokenCookie,
  refreshTokenCookieName,
  setRefreshTokenCookie,
} from "./auth.cookie.js";

export const login = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await loginUser(req.validated.body);

  res.set('Cache-Control', 'no-store');
  setRefreshTokenCookie(res, refreshToken);
  sendResponse(req, res, 200, "Login successful", result);
});

export const googleLogin = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await googleLoginUser(req.validated.body);

  res.set('Cache-Control', 'no-store');
  setRefreshTokenCookie(res, refreshToken);
  sendResponse(req, res, 200, "Login successful", result);
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName];
  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  const { refreshToken: rotatedRefreshToken, ...result } =
    await refreshUserSession(refreshToken);

  res.set('Cache-Control', 'no-store');
  setRefreshTokenCookie(res, rotatedRefreshToken);
  sendResponse(req, res, 200, "Token refreshed successfully", result);
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[refreshTokenCookieName];
  if (refreshToken) {
    await logoutUser(refreshToken);
  }

  res.set('Cache-Control', 'no-store');
  clearRefreshTokenCookie(res);
  sendResponse(req, res, 200, "Logout successful");
});
