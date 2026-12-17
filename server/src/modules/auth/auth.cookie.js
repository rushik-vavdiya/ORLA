import { env } from "../../config/env.js";

/** Cookie name the frontend and refresh/logout routes rely on — do not rename. */
export const refreshTokenCookieName = "refreshToken";

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production" || env.COOKIE_SAME_SITE === "none",
  sameSite: env.COOKIE_SAME_SITE,
  path: "/api/v1/auth",
  maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
};

/**
 * Sets the httpOnly refresh token cookie (path limited to /api/v1/auth).
 */
export const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie(refreshTokenCookieName, refreshToken, refreshCookieOptions);
};

/**
 * Clears the refresh token cookie using the same options (minus maxAge).
 */
export const clearRefreshTokenCookie = (res) => {
  const { maxAge, ...clearOptions } = refreshCookieOptions;
  res.clearCookie(refreshTokenCookieName, clearOptions);
};
