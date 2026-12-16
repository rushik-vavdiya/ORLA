import axios from 'axios'

const AUTH_STORAGE_KEY = 'orla.auth'
const REFRESH_LOCK_KEY = 'orla.auth.refreshLock'
const AUTH_BROADCAST_KEY = 'orla.auth.broadcast'

// Set when a session ends on its own, so the login page can explain why
export const SESSION_EXPIRED_KEY = 'orla.sessionExpired'

let accessToken = null

export const setAccessToken = (token, { schedule = true } = {}) => {
  accessToken = token
  if (schedule) scheduleRefresh(token)
}

export const getAccessToken = () => {
  return accessToken
}

export const clearAccessToken = () => {
  accessToken = null
  clearTimeout(refreshTimer)
}

// A failed refresh ends the session only on 401 (missing, expired or revoked
// refresh token). 403 is often an origin/permission check and must NOT wipe
// a still-valid login.
export const isSessionEnded = (error) => {
  return error.response?.status === 401
}

// ----- Refresh before the access token runs out -----
// Renew one minute early so the user never hits an expired-token error.
const REFRESH_BEFORE_MS = 60 * 1000
const RETRY_AFTER_MS = 30 * 1000
const MAX_TIMER_MS = 2147000000 // setTimeout cannot wait longer than about 24 days
const LOCK_TTL_MS = 12_000

let refreshTimer = null

export const getTokenExpiry = (token) => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).exp * 1000
  } catch {
    return null
  }
}

// True when there is no token, it is invalid, or it expires within the skew window
export const accessTokenNeedsRefresh = (token = accessToken, skewMs = REFRESH_BEFORE_MS) => {
  if (!token) return true

  const expiresAt = getTokenExpiry(token)
  if (!expiresAt) return true

  return expiresAt - Date.now() <= skewMs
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

const readLock = () => {
  try {
    return JSON.parse(localStorage.getItem(REFRESH_LOCK_KEY) || 'null')
  } catch {
    return null
  }
}

const tryAcquireRefreshLock = (lockId) => {
  try {
    const existing = readLock()
    if (existing?.id && existing.expiresAt > Date.now() && existing.id !== lockId) {
      return false
    }

    const next = { id: lockId, expiresAt: Date.now() + LOCK_TTL_MS }
    localStorage.setItem(REFRESH_LOCK_KEY, JSON.stringify(next))
    const confirmed = readLock()
    return confirmed?.id === lockId
  } catch {
    return true // storage unavailable: refresh in this tab only
  }
}

const releaseRefreshLock = (lockId) => {
  try {
    const existing = readLock()
    if (existing?.id === lockId) localStorage.removeItem(REFRESH_LOCK_KEY)
  } catch {
    // Ignore storage failures
  }
}

const waitForCrossTabRefresh = (timeoutMs = LOCK_TTL_MS) =>
  new Promise((resolve, reject) => {
    const started = Date.now()

    const finish = (ok, value) => {
      window.removeEventListener('storage', onStorage)
      clearInterval(poll)
      if (ok) resolve(value)
      else reject(value)
    }

    const onStorage = (event) => {
      if (event.key !== AUTH_STORAGE_KEY || !event.newValue) return

      try {
        const parsed = JSON.parse(event.newValue)
        if (parsed?.accessToken && !accessTokenNeedsRefresh(parsed.accessToken)) {
          setAccessToken(parsed.accessToken)
          finish(true, {
            data: { data: { accessToken: parsed.accessToken, user: parsed.user } }
          })
        }
      } catch {
        // Ignore bad payloads
      }
    }

    const poll = setInterval(() => {
      const persisted = readPersistedAuth()
      if (persisted?.accessToken && !accessTokenNeedsRefresh(persisted.accessToken)) {
        setAccessToken(persisted.accessToken)
        finish(true, {
          data: { data: { accessToken: persisted.accessToken, user: persisted.user } }
        })
        return
      }

      if (Date.now() - started >= timeoutMs) {
        finish(false, Object.assign(new Error('Refresh lock timed out'), { response: { status: 0 } }))
      }
    }, 250)

    window.addEventListener('storage', onStorage)
  })

const broadcastAuth = (payload) => {
  try {
    // Touch a side key so other tabs wake up even when accessToken text is unchanged
    localStorage.setItem(AUTH_BROADCAST_KEY, String(Date.now()))
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage failures
  }
}

// Timers sleep when the laptop sleeps or the tab is in the background.
// When the user comes back, renew the token at once if it is about to expire.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !accessToken) return

    if (accessTokenNeedsRefresh(accessToken)) silentRefresh()
  })
}

// Another tab refreshed: adopt its access token so we do not rotate again
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== AUTH_STORAGE_KEY || !event.newValue) return

    try {
      const parsed = JSON.parse(event.newValue)
      if (!parsed?.accessToken) return

      setAccessToken(parsed.accessToken)
      authListeners.onRefreshed?.({
        accessToken: parsed.accessToken,
        user: parsed.user
      })
    } catch {
      // Ignore bad payloads
    }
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
    localStorage.removeItem(REFRESH_LOCK_KEY)
    localStorage.removeItem(AUTH_BROADCAST_KEY)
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

// ----- Saved copies of the public catalogue -----
// A saved copy is shown at once and refreshed in the background, so pages
// seen before do not wait for the server. Only the shop turns this on:
// the seller and admin panels must always show the latest data.
const CACHE_PREFIX = 'orla.cache:'
const FRESH_MS = 60 * 1000 // younger than this: no request at all

let cacheOn = false
const pending = new Map() // one request at a time for each address

export const enablePublicCache = () => {
  cacheOn = true
}

const clearPublicCache = () => {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Ignore storage failures
  }
}

const readCopy = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const saveCopy = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify({ data, savedAt: Date.now() }))
  } catch {
    clearPublicCache() // storage is full: start again
  }
}

// maxAge: how old a saved copy may be and still be shown
export const cachedGet = (url, { params, maxAge = 10 * 60 * 1000 } = {}) => {
  if (!cacheOn) return Api.get(url, { params })

  const key = CACHE_PREFIX + Api.getUri({ url, params })
  const copy = readCopy(key)
  const age = copy ? Date.now() - copy.savedAt : Infinity

  if (age < FRESH_MS) return Promise.resolve({ data: copy.data })

  let request = pending.get(key)

  if (!request) {
    request = Api.get(url, { params })
      .then((response) => {
        saveCopy(key, response.data)
        return response
      })
      .finally(() => pending.delete(key))

    pending.set(key, request)
  }

  if (age < maxAge) {
    request.catch(() => {}) // the saved copy is already on screen
    return Promise.resolve({ data: copy.data })
  }

  return request
}

// Pass as the third argument when sending a FormData (files). Without it the
// default JSON header would turn the form into JSON and the files would be lost.
export const multipartConfig = {
  headers: { 'Content-Type': 'multipart/form-data' }
}

Api.interceptors.request.use((config) => {
  // After a change (order, review, follow...) the saved copies are out of date
  if (config.method !== 'get' && !config.url?.startsWith('/auth')) clearPublicCache()

  const token = getAccessToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// One refresh at a time. The server rotates the refresh token on every use,
// so two refreshes at once (two requests, two tabs) would look like token
// reuse and log the user out everywhere. Everyone shares this one call.
let refreshPromise = null

export const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const lockId = `${Date.now()}-${Math.random().toString(36).slice(2)}`

      if (!tryAcquireRefreshLock(lockId)) {
        return waitForCrossTabRefresh()
      }

      try {
        const response = await Api.post('/auth/refresh', undefined, { skipAuthRefresh: true })
        const { accessToken: token, user } = response.data.data
        setAccessToken(token)
        broadcastAuth({ accessToken: token, user })
        return response
      } finally {
        releaseRefreshLock(lockId)
      }
    })().finally(() => {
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

    if (status !== 401 || !config || config.skipAuthRefresh || config._retried) {
      throw error
    }

    // Skip refresh when there is no sign of a login (avoids spam while logged out)
    if (!getAccessToken() && !readPersistedAuth()?.user) {
      throw error
    }

    config._retried = true

    // This request used an old token, but the token was renewed while it was
    // on its way (by another request or the timer). Just send it again.
    const sentToken = String(config.headers?.Authorization ?? '').replace(/^Bearer\s+/i, '')

    if (!getAccessToken() || sentToken === getAccessToken()) {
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
