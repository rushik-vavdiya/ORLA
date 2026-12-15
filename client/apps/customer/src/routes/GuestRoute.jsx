import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

const GuestRoute = ({ children }) => {
  const { initialized, user } = useSelector(state => state.auth)

  if (!initialized) {
    return (
      <main className='auth-page'>
        <p role='status'>Restoring your session…</p>
      </main>
    )
  }

  return user ? <Navigate to='/' replace /> : children
}

export default GuestRoute
