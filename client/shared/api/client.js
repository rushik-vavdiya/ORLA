import axios from 'axios'

const AUTH_STORAGE_KEY = 'orla.auth'

// Set when a session ends on its own, so the login page can explain why
export const SESSION_EXPIRED_KEY = 'orla.sessionExpired'

let accessToken = null

export const setAccessToken = (token) => {
  accessToken = token
  scheduleRefresh(token)
}

export const getAccessToken = () => {
  return accessToken
}

export const clearAccessToken = () => {
  accessToken = null
  clearTimeout(refreshTimer)
}

// A failed refresh ends the session only when the server clearly says so:
// 401 (refresh token missing, expired or revoked) or 403 (not allowed).
// Anything else (offline, a server error, a timeout, rate limiting, or an
// unexpected 400) says nothing about the session, so it is kept and we try again.
export const isSessionEnded = (error) => {
  const status = error.response?.status
  return status === 401 || status === 403
}

// ----- Refresh before the access token runs out -----
// The access token lasts 15 minutes. We read its expiry date and renew it
// one minute early, so the user never sees an "expired token" error.
const REFRESH_BEFORE_MS = 60 * 1000
const RETRY_AFTER_MS = 30 * 1000
const MAX_TIMER_MS = 2147000000 // setTimeout cannot wait longer than about 24 days

let refreshTimer = null

const getTokenExpiry = (token) => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).exp * 1000
  } catch {
    return null
  }
}

const scheduleRefresh = (token) => {
  clearTimeout(refreshTimer)

  const expiresAt = token ? getTokenExpiry(token) : null
  if (!expiresAt) return

  const wait = Math.max(expiresAt - Date.now() - REFRESH_BEFORE_MS, 0)
  refreshTimer = setTimeout(silentRefresh, Math.min(wait, MAX_TIMER_MS))
}

// The refresh token is gone or expired: sign the user out everywhere in the app
const endSession = () => {
  clearAccessToken()
  clearPersistedAuth()
  authListeners.onExpired?.()
}

async function silentRefresh() {
  if (!accessToken) return

  try {
    const response = await refreshAccessToken()
    authListeners.onRefreshed?.(response.data.data)
  } catch (error) {
    if (isSessionEnded(error)) endSession()
    else refreshTimer = setTimeout(silentRefresh, RETRY_AFTER_MS) // offline or server busy
  }
}

// Timers sleep when the laptop sleeps or the tab is in the background.
// When the user comes back, renew the token at once if it is about to expire.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !accessToken) return

    const expiresAt = getTokenExpiry(accessToken)
    if (expiresAt && expiresAt - Date.now() < REFRESH_BEFORE_MS) silentRefresh()
  })
}

// The access token lives only in memory (safer against XSS), so a page
// refresh wipes it. We persist { accessToken, user } to localStorage too,
// purely so the UI can restore itself instantly on load instead of
// flashing a logged-out state while the real refresh call is in flight.
// The httpOnly refresh-token cookie remains the actual source of truth —
// this is a best-effort cache the background refresh call will correct.
export const readPersistedAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed?.accessToken || !parsed?.user) return null

    return parsed
  } catch {
    return null
  }
}

export const persistAuth = ({ accessToken: token, user }) => {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ accessToken: token, user }))
  } catch {
    // Ignore storage failures (private browsing, quota, etc.)
  }
}

export const clearPersistedAuth = () => {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage failures
  }
}

export const Api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Pass as the third argument when sending a FormData (files). Without it the
// default JSON header would turn the form into JSON and the files would be lost.
export const multipartConfig = {
  headers: { 'Content-Type': 'multipart/form-data' }
}

Api.interceptors.request.use((config) => {
  const accessToken = getAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

// One refresh at a time. The server rotates the refresh token on every use,
// so two refreshes at once (two requests, two tabs) would look like token
// reuse and log the user out everywhere. Everyone shares this one call.
let refreshPromise = null

export const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = Api.post('/auth/refresh', undefined, { skipAuthRefresh: true })
      .then((response) => {
        const { accessToken: token, user } = response.data.data
        setAccessToken(token)
        persistAuth({ accessToken: token, user })
        return response
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

// Lets the Redux store hear about a silent refresh or a dead session.
const authListeners = { onRefreshed: null, onExpired: null }

export const setAuthListeners = (listeners) => {
  Object.assign(authListeners, listeners)
}

// If a request fails with 401, get a new access token with the refresh
// cookie and repeat the request once. If the refresh itself is refused
// (refresh token expired or revoked) the user is signed out automatically.
Api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    const status = error.response?.status

    if (status !== 401 || !config || config.skipAuthRefresh || config._retried || !getAccessToken()) {
      throw error
    }

    config._retried = true

    // This request used an old token, but the token was renewed while it was
    // on its way (by another request or the timer). Just send it again.
    const sentToken = String(config.headers?.Authorization ?? '').replace('Bearer ', '')

    if (sentToken === getAccessToken()) {
      try {
        const response = await refreshAccessToken()
        authListeners.onRefreshed?.(response.data.data)
      } catch (refreshError) {
        if (isSessionEnded(refreshError)) endSession()
        throw error
      }
    }

    return Api(config)
  }
)
