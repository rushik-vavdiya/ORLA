import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'

const ProtectedRoute = ({ children }) => {
  const { initialized, user } = useSelector(state => state.auth)
  const location = useLocation()

  if (!initialized) {
    return (
      <main className='auth-page'>
        <p role='status'>Restoring your session…</p>
      </main>
    )
  }

  if (user) return children

  // Open the login popup; after login it brings the user back here
  return (
    <Navigate
      to={{ pathname: '/', search: '?auth=login' }}
      state={{ from: location.pathname + location.search }}
      replace
    />
  )
}

export default ProtectedRoute
