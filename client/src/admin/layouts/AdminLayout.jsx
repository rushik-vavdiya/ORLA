import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Outlet } from 'react-router-dom'
import AdminHeader from '../components/AdminHeader.jsx'
import AdminSidebar from '../components/AdminSidebar.jsx'
import { getSellerDashboardStatsThunk } from '../../features/seller/redux/seller.thunk.js'

// The frame of every admin page: sidebar on the left, header on top,
// and the current page rendered by <Outlet /> below it.
const AdminLayout = () => {
  const dispatch = useDispatch()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Load the counts behind the notification badges
  useEffect(() => {
    dispatch(getSellerDashboardStatsThunk())
  }, [dispatch])

  // The mobile drawer closes with Escape and stops the page behind it from scrolling
  useEffect(() => {
    if (!sidebarOpen) return undefined

    const onKeyDown = event => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [sidebarOpen])

  return (
    <div className='dashboard min-h-screen bg-ivory text-ink lg:pl-64'>
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <AdminHeader onMenuClick={() => setSidebarOpen(true)} />
      <main id='main' className='p-4 sm:p-6 lg:p-8'>
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
