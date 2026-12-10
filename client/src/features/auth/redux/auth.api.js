import {
  Api,
  clearAccessToken,
  clearPersistedAuth,
  getAccessToken,
  isSessionEnded,
  persistAuth,
  readPersistedAuth,
  refreshAccessToken,
  setAccessToken
} from '../../../app/api.js'

export {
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


export const getCurrentUser = () => Api.get('/users/me')
