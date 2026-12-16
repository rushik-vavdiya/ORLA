import { Suspense, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import PanelHeader from '../components/panel/PanelHeader.jsx'
import Loader from '../components/common/Loader.jsx'
import PanelSidebar from '../components/panel/PanelSidebar.jsx'

// The frame of every admin and seller page: sidebar on the left, header on top,
// and the current page rendered by <Outlet /> below it.
const PanelLayout = ({ navigation, navItems, label, homePath, badges, headerActions }) => {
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
      <PanelSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        navigation={navigation}
        label={label}
        homePath={homePath}
        badges={badges}
      />
      <PanelHeader
        onMenuClick={() => setSidebarOpen(true)}
        navItems={navItems}
        fallbackTitle={label}
        actions={headerActions}
      />
      <main id='main' className='p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24'>
        {/* The sidebar and header stay while a page is loading */}
        <Suspense fallback={<Loader className='min-h-[50vh]' />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}

export default PanelLayout
