import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBell, FiBriefcase, FiTruck } from 'react-icons/fi'
import { selectPendingSellerCount } from '@shared/redux/slices/seller.slice.js'
import { selectPendingDeliveryCount } from '@shared/redux/slices/delivery.slice.js'

// The bell in the header. Each kind of notification is one entry in the list below.
const AdminNotifications = () => {
  const pendingSellers = useSelector(selectPendingSellerCount)
  const pendingDelivery = useSelector(selectPendingDeliveryCount)
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  // Close on an outside click or Escape
  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = event => {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const notifications = []

  if (pendingSellers > 0) {
    notifications.push({
      id: 'pending-sellers',
      icon: FiBriefcase,
      title: `${pendingSellers} seller ${pendingSellers === 1 ? 'application' : 'applications'} pending`,
      text: 'Review and approve new sellers',
      to: '/admin/sellers'
    })
  }

  if (pendingDelivery > 0) {
    notifications.push({
      id: 'pending-delivery',
      icon: FiTruck,
      title: `${pendingDelivery} delivery ${pendingDelivery === 1 ? 'application' : 'applications'} pending`,
      text: 'Review and approve delivery partners',
      to: '/admin/delivery'
    })
  }

  const badgeCount = pendingSellers + pendingDelivery
  const total = notifications.length

  return (
    <div ref={menuRef} className='relative flex items-center'>
      <button
        type='button'
        onClick={() => setOpen(current => !current)}
        aria-label={total ? `Notifications, ${badgeCount} pending` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup='menu'
        className='relative grid size-10 place-items-center text-ink-soft transition-colors hover:bg-ivory hover:text-ink'
      >
        <FiBell aria-hidden='true' className='size-[18px]' />
        {badgeCount > 0 && (
          <span className='absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white'>
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div role='menu' className='absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] border border-line bg-white shadow-[0_12px_32px_-12px_rgba(23,22,20,0.3)]'>
          <p className='border-b border-line px-4 py-3 text-sm font-semibold'>Notifications</p>

          {notifications.length === 0 ? (
            <p className='px-4 py-8 text-center text-sm text-ink-soft'>You are all caught up.</p>
          ) : (
            <ul className='divide-y divide-line'>
              {notifications.map(({ id, icon: Icon, title, text, to }) => (
                <li key={id}>
                  <Link
                    to={to}
                    role='menuitem'
                    onClick={() => setOpen(false)}
                    className='flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-ivory'
                  >
                    <span className='grid size-9 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
                      <Icon aria-hidden='true' className='size-4' />
                    </span>
                    <span>
                      <span className='block text-sm font-medium'>{title}</span>
                      <span className='block text-xs text-ink-soft'>{text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default AdminNotifications
