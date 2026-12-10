import { env } from '../../config/env.js'

export const refreshTokenCookieName = 'refreshToken'

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
  sameSite: env.COOKIE_SAME_SITE,
  path: '/api/v1/auth',
  maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000
}

export const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie(refreshTokenCookieName, refreshToken, refreshCookieOptions)
}

export const clearRefreshTokenCookie = (res) => {
  const { maxAge, ...clearOptions } = refreshCookieOptions
  res.clearCookie(refreshTokenCookieName, clearOptions)
}
