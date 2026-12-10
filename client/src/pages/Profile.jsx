import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FiGrid, FiLogOut, FiMapPin } from 'react-icons/fi'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import Container from '../components/ui/Container.jsx'
import { logoutThunk } from '../features/auth/redux/auth.thunk.js'

// Add a section: one entry here and one child route in App.jsx
const sections = [
  { to: '/profile', label: 'Overview', icon: FiGrid, end: true },
  { to: '/profile/addresses', label: 'Addresses', icon: FiMapPin }
]

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('') || '?'

const navItemClass = ({ isActive }) =>
  `relative flex shrink-0 items-center gap-3 px-4 py-3 text-sm transition-colors max-lg:rounded-full max-lg:border ${
    isActive
      ? 'bg-ink font-semibold text-ivory max-lg:border-ink lg:bg-ivory lg:text-ink lg:before:absolute lg:before:inset-y-2 lg:before:left-0 lg:before:w-0.5 lg:before:bg-clay'
      : 'text-ink-soft hover:text-ink max-lg:border-line max-lg:bg-white lg:hover:bg-ivory'
  }`

const Profile = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(state => state.auth.user)
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    const result = await dispatch(logoutThunk())
    setLoggingOut(false)

    if (logoutThunk.fulfilled.match(result)) navigate('/', { replace: true })
  }

  const firstName = user?.name?.split(' ')[0] || 'there'

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main' className='min-h-[70vh] pb-20'>
        <div className='border-b border-line bg-white'>
          <Container className='py-8 sm:py-12'>
            <nav
              aria-label='Breadcrumb'
              className='mb-4 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft'
            >
              <Link to='/' className='transition-colors hover:text-ink'>Home</Link>
              <span aria-hidden='true'>/</span>
              <span className='text-ink'>My account</span>
            </nav>
            <h1 className='font-display text-[clamp(32px,4.2vw,52px)] font-semibold leading-none tracking-[-0.045em]'>
              Hello, {firstName}
              <span className='text-clay'>.</span>
            </h1>
            <p className='mt-3 max-w-[56ch] text-sm leading-relaxed text-ink-soft sm:text-[15px]'>
              Manage your details and where we deliver your orders.
            </p>
          </Container>
        </div>

        <Container className='mt-8 grid gap-6 sm:mt-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-10'>
          <aside aria-label='Account menu' className='lg:sticky lg:top-28'>
            <div className='border-line bg-white lg:border'>
              <div className='hidden items-center gap-4 border-b border-line p-5 lg:flex'>
                <span
                  aria-hidden='true'
                  className='grid size-12 shrink-0 place-items-center rounded-full bg-ink font-display text-base font-semibold tracking-wide text-ivory'
                >
                  {getInitials(user?.name)}
                </span>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-semibold'>{user?.name}</p>
                  <p className='truncate text-xs text-ink-soft'>{user?.email}</p>
                </div>
              </div>

              <nav className='flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0 lg:p-2 lg:pb-2'>
                {sections.map(({ to, label, icon: Icon, end }) => (
                  <NavLink key={to} to={to} end={end} className={navItemClass}>
                    <Icon aria-hidden='true' className='size-[17px] shrink-0' />
                    {label}
                  </NavLink>
                ))}
                <button
                  type='button'
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className='flex shrink-0 items-center gap-3 px-4 py-3 text-sm text-ink-soft transition-colors hover:text-bad disabled:opacity-60 max-lg:rounded-full max-lg:border max-lg:border-line max-lg:bg-white lg:mt-2 lg:border-t lg:border-line lg:pt-4'
                >
                  <FiLogOut aria-hidden='true' className='size-[17px] shrink-0' />
                  {loggingOut ? 'Signing out…' : 'Log out'}
                </button>
              </nav>
            </div>
          </aside>

          <section aria-live='polite' className='min-w-0'>
            <Outlet />
          </section>
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default Profile
