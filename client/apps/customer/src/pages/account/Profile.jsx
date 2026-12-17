import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FiCreditCard, FiGrid, FiHeart, FiLock, FiLogOut, FiMapPin, FiPackage, FiStar, FiUser } from 'react-icons/fi'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Container from '../../components/common/Container.jsx'
import { logoutThunk } from '@shared/redux/thunks/auth.thunk.js'
import Avatar from '../../components/common/Avatar.jsx'

// Same dashboard look as the seller and admin apps, under the store navbar.
// Add a section: one entry here and one child route in App.jsx
const BASE = '/profile'

const navigation = [
  {
    title: 'Account',
    items: [
      { label: 'Overview', to: BASE, icon: FiGrid, end: true },
      { label: 'Personal details', to: `${BASE}/details`, icon: FiUser },
      { label: 'Addresses', to: `${BASE}/addresses`, icon: FiMapPin },
      { label: 'Password', to: `${BASE}/security`, icon: FiLock }
    ]
  },
  {
    title: 'Shopping',
    items: [
      { label: 'My orders', to: `${BASE}/orders`, icon: FiPackage },
      { label: 'Payments', to: `${BASE}/payments`, icon: FiCreditCard },
      { label: 'Write a review', to: `${BASE}/reviews`, icon: FiStar },
      { label: 'Followed stores', to: `${BASE}/following`, icon: FiHeart }
    ]
  }
]

const linkClass = ({ isActive }) =>
  `relative flex shrink-0 items-center gap-3 px-4 py-2.5 text-sm transition-colors max-lg:rounded-full max-lg:border ${
    isActive
      ? 'font-semibold text-ivory max-lg:border-ink max-lg:bg-ink lg:bg-white/10 lg:before:absolute lg:before:inset-y-0 lg:before:left-0 lg:before:w-0.5 lg:before:bg-clay'
      : 'text-ink-soft hover:text-ink max-lg:border-line max-lg:bg-white lg:text-ivory/65 lg:hover:bg-white/5 lg:hover:text-ivory'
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

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main' className='dashboard min-h-[70vh] bg-white pb-20'>
        <Container className='grid grid-cols-1 gap-6 pt-6 sm:pt-8 lg:grid-cols-[256px_minmax(0,1fr)] lg:items-start lg:gap-8'>
          <aside aria-label='Account menu' className='lg:sticky lg:top-28 lg:bg-ink lg:p-4 lg:text-ivory'>
            <div className='mb-6 hidden items-center gap-4 border-b border-white/10 pb-6 lg:flex'>
              <Avatar src={user?.avatar} name={user?.name} className='size-12 text-sm !bg-clay !text-white' />
              <div className='min-w-0'>
                <p className='truncate text-sm font-semibold'>{user?.name}</p>
                <p className='truncate text-xs text-ivory/60'>{user?.email}</p>
              </div>
            </div>

            <nav aria-label='Account sections' className='flex gap-2 overflow-x-auto pb-1 lg:block lg:overflow-visible lg:pb-0'>
              {navigation.map(group => (
                <div key={group.title} className='flex gap-2 lg:mb-6 lg:block'>
                  <p className='mb-2 hidden px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-clay lg:block'>
                    {group.title}
                  </p>
                  <ul className='flex gap-2 lg:grid lg:gap-0'>
                    {group.items.map(({ label, to, icon: Icon, end }) => (
                      <li key={to}>
                        <NavLink to={to} end={end} className={linkClass}>
                          <Icon aria-hidden='true' className='size-[17px] shrink-0' />
                          <span className='whitespace-nowrap'>{label}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            <div className='mt-2 hidden border-t border-white/10 pt-4 lg:block'>
              <button
                type='button'
                onClick={handleLogout}
                disabled={loggingOut}
                className='flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ivory/65 transition-colors hover:text-white disabled:opacity-60'
              >
                <FiLogOut aria-hidden='true' className='size-[17px] shrink-0' />
                {loggingOut ? 'Signing out…' : 'Log out'}
              </button>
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
