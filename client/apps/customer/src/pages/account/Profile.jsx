import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FiArrowUpRight, FiCreditCard, FiGrid, FiHeart, FiLayout, FiLock, FiLogOut, FiMapPin, FiPackage, FiStar, FiUser } from 'react-icons/fi'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Container from '../../components/common/Container.jsx'
import { logoutThunk } from '@shared/redux/thunks/auth.thunk.js'
import Avatar from '../../components/common/Avatar.jsx'
import { dashboardFor } from '../../utils/roleDashboard.js'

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
  `relative flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors max-lg:border lg:rounded-lg ${
    isActive
      ? 'font-semibold text-ink max-lg:border-ink max-lg:bg-ink max-lg:text-ivory lg:bg-clay/[0.08] lg:before:absolute lg:before:inset-y-2 lg:before:left-0 lg:before:w-[3px] lg:before:rounded-full lg:before:bg-clay'
      : 'text-ink-soft hover:text-ink max-lg:border-line max-lg:bg-white lg:hover:bg-ivory'
  }`

const Profile = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(state => state.auth.user)
  const [loggingOut, setLoggingOut] = useState(false)
  const dashboard = dashboardFor(user?.role)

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
      <main id='main' className='dashboard min-h-[70vh] bg-ivory pb-20'>
        <Container className='grid grid-cols-1 gap-6 pt-6 sm:pt-10 lg:grid-cols-[272px_minmax(0,1fr)] lg:items-start lg:gap-8'>
          <aside aria-label='Account menu' className='min-w-0 lg:sticky lg:top-28'>
            <div className='lg:overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-white'>
              {/* Who is signed in */}
              <div className='mb-4 flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 lg:mb-0 lg:rounded-none lg:border-0 lg:border-b lg:p-5'>
                <Avatar src={user?.avatar} name={user?.name} className='size-12 shrink-0 text-sm !bg-clay !text-white' />
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-sm font-semibold'>{user?.name}</p>
                  <p className='truncate text-xs text-ink-soft'>{user?.email}</p>
                  <span className='mt-1.5 inline-block rounded-full bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                    {user?.role || 'customer'}
                  </span>
                </div>
              </div>

              <div className='lg:p-3'>
                {dashboard && (
                  <a
                    href={dashboard.to}
                    className='group mb-4 flex items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-clay lg:mb-3'
                  >
                    <FiLayout aria-hidden='true' className='size-[17px] shrink-0' />
                    <span className='flex-1'>{dashboard.label}</span>
                    <FiArrowUpRight aria-hidden='true' className='size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
                  </a>
                )}

                <nav aria-label='Account sections' className='flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:block lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden'>
                  {navigation.map(group => (
                    <div key={group.title} className='flex gap-2 lg:mb-4 lg:block lg:last:mb-0'>
                      <p className='mb-1.5 hidden px-4 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft lg:block'>
                        {group.title}
                      </p>
                      <ul className='flex gap-2 lg:grid lg:gap-0.5'>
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
              </div>

              <div className='hidden border-t border-line p-3 lg:block'>
                <button
                  type='button'
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className='flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm text-ink-soft transition-colors hover:bg-bad/5 hover:text-bad disabled:opacity-60'
                >
                  <FiLogOut aria-hidden='true' className='size-[17px] shrink-0' />
                  {loggingOut ? 'Signing out…' : 'Log out'}
                </button>
              </div>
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
