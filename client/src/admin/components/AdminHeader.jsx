import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { FiChevronDown, FiLogOut, FiMenu, FiSearch } from 'react-icons/fi'
import { logoutThunk } from '../../features/auth/redux/auth.thunk.js'
import { adminNavItems } from '../config/navigation.js'
import AdminNotifications from './AdminNotifications.jsx'

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('') || '?'

const iconButtonClass =
  'grid size-10 place-items-center text-ink-soft transition-colors hover:bg-ivory hover:text-ink'

const AdminHeader = ({ onMenuClick }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const user = useSelector(state => state.auth.user)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const menuRef = useRef(null)

  // Close the user menu on an outside click or Escape
  useEffect(() => {
    if (!menuOpen) return undefined

    const onPointerDown = event => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false)
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const pageTitle =
    adminNavItems.find(item => (item.end ? pathname === item.to : pathname.startsWith(item.to)))
      ?.label || 'Admin'

  const handleLogout = async () => {
    setLoggingOut(true)
    const result = await dispatch(logoutThunk())
    setLoggingOut(false)

    if (logoutThunk.fulfilled.match(result)) navigate('/login', { replace: true })
  }

  return (
    <header className='sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white px-4 sm:px-6 lg:px-8'>
      <button
        type='button'
        onClick={onMenuClick}
        aria-label='Open menu'
        className={`${iconButtonClass} -ml-2 lg:hidden`}
      >
        <FiMenu aria-hidden='true' className='size-5' />
      </button>

      <h1 className='font-display text-lg font-semibold tracking-[-0.02em] sm:text-xl'>
        {pageTitle}
      </h1>

      <div className='ml-auto flex items-center gap-1 sm:gap-2'>
        <label className='relative hidden md:block'>
          <span className='sr-only'>Search</span>
          <FiSearch aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
          <input
            type='search'
            placeholder='Search…'
            className='h-10 w-64 border border-line bg-ivory pl-9 pr-3 text-sm outline-none transition focus:border-clay focus:bg-white focus:ring-1 focus:ring-clay lg:w-80'
          />
        </label>

        <AdminNotifications />

        <div ref={menuRef} className='relative'>
          <button
            type='button'
            onClick={() => setMenuOpen(open => !open)}
            aria-expanded={menuOpen}
            aria-haspopup='menu'
            className='flex items-center gap-3 py-1 pl-2 pr-1 transition-colors hover:bg-ivory sm:pr-2'
          >
            <span
              aria-hidden='true'
              className='grid size-9 place-items-center rounded-full bg-ink font-display text-xs font-semibold tracking-wide text-ivory'
            >
              {getInitials(user?.name)}
            </span>
            <span className='hidden text-left sm:block'>
              <span className='block max-w-[140px] truncate text-sm font-medium leading-tight'>{user?.name}</span>
              <span className='block text-[11px] capitalize leading-tight text-ink-soft'>{user?.role}</span>
            </span>
            <FiChevronDown aria-hidden='true' className={`hidden size-4 text-ink-soft transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {menuOpen && (
            <div role='menu' className='absolute right-0 top-full mt-2 w-60 border border-line bg-white shadow-[0_12px_32px_-12px_rgba(23,22,20,0.3)]'>
              <div className='border-b border-line px-4 py-3'>
                <p className='truncate text-sm font-semibold'>{user?.name}</p>
                <p className='truncate text-xs text-ink-soft'>{user?.email}</p>
              </div>
              <button
                type='button'
                role='menuitem'
                onClick={handleLogout}
                disabled={loggingOut}
                className='flex w-full items-center gap-3 px-4 py-3 text-sm text-ink-soft transition-colors hover:bg-ivory hover:text-bad disabled:opacity-60'
              >
                <FiLogOut aria-hidden='true' className='size-4' />
                {loggingOut ? 'Signing out…' : 'Log out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default AdminHeader
