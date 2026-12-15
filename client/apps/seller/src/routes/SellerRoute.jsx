import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

// Only signed-in sellers may see the seller dashboard
const SellerRoute = ({ children }) => {
  const { initialized, user } = useSelector(state => state.auth)

  if (!initialized) {
    return (
      <main className='grid min-h-screen place-items-center bg-ivory'>
        <p role='status' className='text-sm text-ink-soft'>Restoring your session…</p>
      </main>
    )
  }

  if (!user) return <Navigate to='/login' replace />

  return user.role === 'seller' ? children : <Navigate to='/' replace />
}

export default SellerRoute
