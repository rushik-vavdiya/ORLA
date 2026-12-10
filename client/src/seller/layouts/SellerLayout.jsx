import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import SellerHeader from '../components/SellerHeader.jsx'
import SellerSidebar from '../components/SellerSidebar.jsx'

// The frame of every seller page: sidebar on the left, header on top,
// and the current page rendered by <Outlet /> below it.
const SellerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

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
      <SellerSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <SellerHeader onMenuClick={() => setSidebarOpen(true)} />
      <main id='main' className='p-4 sm:p-6 lg:p-8'>
        <Outlet />
      </main>
    </div>
  )
}

export default SellerLayout
