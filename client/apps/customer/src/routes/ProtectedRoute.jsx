import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

const ProtectedRoute = ({ children }) => {
  const { initialized, user } = useSelector(state => state.auth)

  if (!initialized) {
    return (
      <main className='auth-page'>
        <p role='status'>Restoring your session…</p>
      </main>
    )
  }

  return user ? children : <Navigate to='/login' replace />
}

export default ProtectedRoute
