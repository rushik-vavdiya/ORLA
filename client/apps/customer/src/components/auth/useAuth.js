// Replaces the Auth starter's AuthContext: same useAuth() shape, but the
// login lives in ORLA's Redux store, so cart, wishlist, sockets and the
// other apps keep working as before.
import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { loginThunk, verifyEmailThunk } from '@shared/redux/thunks/auth.thunk.js'
import { ROLE_INFO } from '@shared/config/roles.js'

export const homeForRole = (role) => ROLE_INFO[role]?.home || '/'

// The thunks reject with { message, code, errors }; the starter's forms read
// errors the axios way (error.response.data), so rebuild that shape.
const runThunk = async (dispatch, thunk, arg) => {
  const result = await dispatch(thunk(arg))
  if (thunk.fulfilled.match(result)) return result.payload.user

  const details = result.meta?.details || {}
  const error = new Error(result.payload || 'Something went wrong')
  error.response = { data: { message: result.payload, code: details.code, errors: details.errors } }
  if (details.offline) error.request = true
  throw error
}

export const useAuth = () => {
  const dispatch = useDispatch()
  const { user, initialized } = useSelector((state) => state.auth)

  // Same arguments as the Auth starter: login(email, password), verifyEmail(email, otp)
  const login = useCallback(
    (email, password) => runThunk(dispatch, loginThunk, { email, password }),
    [dispatch]
  )
  const verifyEmail = useCallback(
    (email, otp) => runThunk(dispatch, verifyEmailThunk, { email, otp }),
    [dispatch]
  )

  return { user, loading: !initialized, login, verifyEmail }
}
