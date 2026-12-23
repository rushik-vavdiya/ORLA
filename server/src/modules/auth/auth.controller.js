// Copied from the Auth starter (modules/auth/auth.controller.js), using ORLA's
// sendResponse(req, res, ...) and req.validated.body / req.auth conventions.
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import User from "../user/user.model.js";
import * as authService from "./auth.service.js";
import { crmSyncUser } from "../crm/crm.service.js";
import { REFRESH_COOKIE, setRefreshCookie, clearRefreshCookie } from "./auth.cookie.js";

const body = (req) => req.validated?.body ?? req.body;

// Puts the refresh token in the cookie and returns the rest as JSON
const sendLogin = (req, res, message, { user, accessToken, refreshToken }) => {
  setRefreshCookie(res, refreshToken);
  return sendResponse(req, res, 200, message, { user, accessToken });
};

const getRefreshToken = (req) => req.cookies?.[REFRESH_COOKIE];

export const register = asyncHandler(async (req, res) => {
  const data = await authService.register(body(req), req.file);
  sendResponse(req, res, 201, "Account created. Check your email for the verification code.", data);
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(body(req), req);
  if (result.user?.role === "customer") crmSyncUser({ ...result.user, _id: result.user.id }); // CRM: fire and forget, never throws
  sendLogin(req, res, "Email verified. Welcome!", result);
});

export const resendVerification = asyncHandler(async (req, res) => {
  await authService.resendVerification(body(req).email);
  sendResponse(req, res, 200, "If this email needs verifying, a new code is on its way.");
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(body(req), req);
  sendLogin(req, res, "Logged in", result);
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    const result = await authService.refresh(getRefreshToken(req), req);
    sendLogin(req, res, "Token refreshed", result);
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(getRefreshToken(req));
  clearRefreshCookie(res);
  sendResponse(req, res, 200, "Logged out");
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.auth.userId);
  clearRefreshCookie(res);
  sendResponse(req, res, 200, "Logged out from all devices");
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(body(req).email);
  sendResponse(req, res, 200, "If an account exists for this email, a reset code is on its way.");
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(body(req));
  clearRefreshCookie(res);
  sendResponse(req, res, 200, "Password changed. Please log in with your new password.");
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.auth.userId, body(req), getRefreshToken(req));
  sendResponse(req, res, 200, "Password changed. Other devices were logged out.", data);
});

export const getMe = asyncHandler(async (req, res) => {
  const user = req.user || (await User.findById(req.auth.userId));
  sendResponse(req, res, 200, "Current user", { user: authService.toClientUser(user) });
});

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await authService.listSessions(req.auth.userId, getRefreshToken(req));
  sendResponse(req, res, 200, "Active devices", { sessions });
});

export const revokeSession = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.auth.userId, req.params.id);
  sendResponse(req, res, 200, "Device logged out");
});
