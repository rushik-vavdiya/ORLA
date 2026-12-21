import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { SESSION_EXPIRED_KEY } from '@shared/api/client.js'

// The old auth pages (/login, /register, /forgot-password) are now the popup.
// Links and the seller / admin / delivery apps still send people to those
// addresses, so open the home page with the right popup instead.
const AuthRedirect = ({ view }) => {
  const location = useLocation()

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1') {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY)
      toast('Your session has ended. Please sign in again.', { id: 'session-ended' })
    }
  }, [])

  const from = typeof location.state?.from === 'string' ? location.state.from : undefined

  return <Navigate to={{ pathname: '/', search: `?auth=${view}` }} state={{ from }} replace />
}

export default AuthRedirect
