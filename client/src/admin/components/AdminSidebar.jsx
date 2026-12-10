import { useSelector } from 'react-redux'
import { NavLink } from 'react-router-dom'
import { FiExternalLink, FiX } from 'react-icons/fi'
import { selectPendingSellerCount } from '../../features/seller/redux/seller.slice.js'
import { adminNavigation } from '../config/navigation.js'

const linkClass = ({ isActive }) =>
  `group relative flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? 'bg-white/10 font-medium text-ivory before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-clay'
      : 'text-ivory/65 hover:bg-white/5 hover:text-ivory'
  }`

// Fixed on large screens, a slide-in drawer on small ones
const AdminSidebar = ({ open, onClose }) => {
  // Counts shown as badges next to links (a link names its count with `badge`)
  const badges = { pendingSellers: useSelector(selectPendingSellerCount) }

  return (
  <>
    <div
      aria-hidden='true'
      onClick={onClose}
      className={`fixed inset-0 z-40 bg-ink/50 transition-opacity duration-300 lg:hidden ${
        open ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    />

    <aside
      aria-label='Admin navigation'
      className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink text-ivory transition-transform duration-300 ease-orla lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className='flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5'>
        <NavLink to='/admin' onClick={onClose} className='flex items-baseline gap-2.5'>
          <span className='font-display text-xl font-semibold tracking-[0.28em]'>ORLA</span>
          <span className='border border-clay px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-clay'>
            Admin
          </span>
        </NavLink>
        <button
          type='button'
          onClick={onClose}
          aria-label='Close menu'
          className='grid size-9 place-items-center text-ivory/70 transition-colors hover:text-ivory lg:hidden'
        >
          <FiX aria-hidden='true' className='size-5' />
        </button>
      </div>

      <nav className='flex-1 overflow-y-auto px-3 py-5'>
        {adminNavigation.map(group => (
          <div key={group.title} className='mb-6 last:mb-0'>
            <p className='mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory/40'>
              {group.title}
            </p>
            <ul className='grid gap-0.5'>
              {group.items.map(({ label, to, icon: Icon, end, badge }) => (
                <li key={to}>
                  <NavLink to={to} end={end} onClick={onClose} className={linkClass}>
                    <Icon aria-hidden='true' className='size-[17px] shrink-0' />
                    {label}
                    {badges[badge] > 0 && (
                      <span className='ml-auto grid min-w-[22px] place-items-center rounded-full bg-clay px-1.5 text-[11px] font-semibold leading-[22px] text-white'>
                        {badges[badge] > 99 ? '99+' : badges[badge]}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className='shrink-0 border-t border-white/10 p-3'>
        <a
          href='/'
          className='flex items-center gap-3 px-3 py-2.5 text-sm text-ivory/65 transition-colors hover:bg-white/5 hover:text-ivory'
        >
          <FiExternalLink aria-hidden='true' className='size-[17px] shrink-0' />
          View storefront
        </a>
      </div>
    </aside>
  </>
  )
}

export default AdminSidebar
