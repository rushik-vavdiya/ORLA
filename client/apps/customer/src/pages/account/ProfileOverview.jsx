import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiChevronRight, FiHeart, FiLock, FiMapPin, FiPackage, FiShoppingBag, FiStar
} from 'react-icons/fi'
import AddressLines from '../../components/account/AddressLines.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { getMyOrdersThunk } from '@shared/redux/thunks/orders.thunk.js'
import Avatar from '../../components/common/Avatar.jsx'
import ProfilePhotoControls from '../../components/account/ProfilePhotoControls.jsx'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { STATUS_STYLES, formatPrice } from './orderStatus.js'

const StatCard = ({ icon: Icon, label, value, to, tone }) => (
  <Link
    to={to}
    className='group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-white p-5 transition-colors hover:border-clay/40'
  >
    <span className={`grid size-12 shrink-0 place-items-center rounded-full ${tone}`}>
      <Icon aria-hidden='true' className='size-5' />
    </span>
    <div className='min-w-0 flex-1'>
      <p className='font-display text-3xl font-semibold leading-none tabular-nums'>{value}</p>
      <p className='mt-2 text-xs text-ink-soft'>{label}</p>
    </div>
    <FiChevronRight aria-hidden='true' className='size-4 text-ink-soft transition-transform group-hover:translate-x-1' />
  </Link>
)

const Panel = ({ title, action, children, className = '' }) => (
  <section className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-white ${className}`}>
    <div className='flex items-center justify-between border-b border-line px-5 py-4'>
      <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{title}</h3>
      {action}
    </div>
    {children}
  </section>
)

const linkAction = (to, label) => (
  <Link to={to} className='text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 transition-colors hover:text-clay hover:underline'>
    {label}
  </Link>
)

const quickActions = [
  { to: '/profile/orders', label: 'Track an order', icon: FiPackage },
  { to: '/profile/addresses', label: 'Manage addresses', icon: FiMapPin },
  { to: '/profile/reviews', label: 'Write a review', icon: FiStar },
  { to: '/deliver-with-orla#apply', label: 'Deliver with ORLA', icon: FiPackage },
  { to: '/profile/security', label: 'Change password', icon: FiLock }
]

const ProfileOverview = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const addresses = useSelector(state => state.address.items)
  const { orders, pagination } = useSelector(state => state.orders)
  const wishlistCount = useSelector(state => state.wishlist.items.length)
  const bagCount = useSelector(state => state.cart.totalItems)

  useEffect(() => {
    dispatch(getAddressesThunk())
    dispatch(getMyOrdersThunk({ page: 1, limit: 3 }))
  }, [dispatch])

  const defaultAddress = addresses.find(address => address.isDefault)
  const recentOrders = orders.slice(0, 3)
  const firstName = user?.name?.split(' ')[0] || 'there'
  const role = user?.role ? user.role[0].toUpperCase() + user.role.slice(1) : 'Customer'

  const details = [
    ['Full name', user?.name],
    ['Email address', user?.email],
    ['Account type', role]
  ]

  return (
    <div className='grid gap-6'>
      <header className='relative overflow-hidden rounded-2xl bg-ink p-6 text-ivory sm:p-8'>
        <span aria-hidden='true' className='absolute -right-16 -top-20 size-64 rounded-full bg-clay/25 blur-3xl' />
        <div className='relative flex flex-wrap items-end justify-between gap-6'>
          <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
            <Avatar src={user?.avatar} name={user?.name} className='size-16 shrink-0 text-xl ring-4 ring-white/10 !bg-clay !text-white sm:size-20 sm:text-2xl' />
            <div className='min-w-0'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/60'>Your account</p>
              <h2 className='mt-1 font-display text-[clamp(26px,3vw,38px)] font-semibold leading-tight tracking-[-0.03em]'>
                Hello, {firstName}<span className='text-clay'>.</span>
              </h2>
              <div className='text-ink'>
                <ProfilePhotoControls />
              </div>
            </div>
          </div>
          <Link
            to='/collection'
            className='inline-flex min-h-11 items-center rounded-full bg-ivory px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-clay hover:text-ivory'
          >
            Continue shopping
          </Link>
        </div>
      </header>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <StatCard icon={FiPackage} label='Total orders' value={pagination?.totalOrders ?? 0} to='/profile/orders' tone='bg-clay/10 text-clay' />
        <StatCard icon={FiMapPin} label='Saved addresses' value={addresses.length} to='/profile/addresses' tone='bg-ok/10 text-ok' />
        <StatCard icon={FiHeart} label='Wishlist items' value={wishlistCount} to='/collection' tone='bg-bad/10 text-bad' />
        <StatCard icon={FiShoppingBag} label='Items in your bag' value={bagCount} to='/collection' tone='bg-ink/10 text-ink' />
      </div>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]'>
        <Panel title='Recent orders' action={linkAction('/profile/orders', 'View all')}>
          {recentOrders.length === 0 ? (
            <div className='grid flex-1 place-items-center p-8 text-center'>
              <div>
                <span className='mx-auto grid size-12 place-items-center rounded-full bg-ivory'>
                  <FiPackage aria-hidden='true' className='size-5' />
                </span>
                <p className='mt-3 text-sm text-ink-soft'>You have not placed any orders yet.</p>
                <Link
                  to='/collection'
                  className='mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                >
                  Start shopping
                </Link>
              </div>
            </div>
          ) : (
            <ul className='divide-y divide-line'>
              {recentOrders.map(order => {
                const style = STATUS_STYLES[order.orderStatus] || STATUS_STYLES.pending

                return (
                  <li key={order._id}>
                    <Link
                      to={`/profile/orders/${order._id}`}
                      className='flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-ivory/60'
                    >
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-semibold'>{order.orderNumber}</p>
                        <p className='mt-0.5 text-xs text-ink-soft'>
                          {formatDate(order.createdAt)}
                          {order.orderStatus !== 'cancelled' &&
                            order.orderStatus !== 'returned' &&
                            order.orderStatus !== 'delivered' && (
                              <> · Est. by {formatEstimatedDelivery(order)}</>
                            )}
                        </p>
                      </div>
                      <StatusPill {...style}>{style.label}</StatusPill>
                      <p className='text-sm font-semibold tabular-nums'>{formatPrice(order.totalPaise)}</p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel title='Quick actions'>
          <ul className='grid gap-2 p-3'>
            {quickActions.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className='group flex items-center gap-3 px-3 py-3 text-sm font-medium transition-colors hover:bg-ivory'
                >
                  <span className='grid size-9 place-items-center rounded-full bg-ivory transition-colors group-hover:bg-white'>
                    <Icon aria-hidden='true' className='size-4' />
                  </span>
                  <span className='flex-1'>{label}</span>
                  <FiChevronRight aria-hidden='true' className='size-4 text-ink-soft transition-transform group-hover:translate-x-1' />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className='grid gap-6 xl:grid-cols-2'>
        <Panel title='Account details' action={linkAction('/profile/details', 'Edit details')}>
          <dl className='divide-y divide-line px-5'>
            {details.map(([label, value]) => (
              <div key={label} className='grid gap-1 py-4 sm:grid-cols-[130px_1fr]'>
                <dt className='text-xs text-ink-soft'>{label}</dt>
                <dd className='break-words text-sm font-medium'>{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title='Default delivery address' action={linkAction('/profile/addresses', 'Manage')}>
          <div className='flex-1 p-5'>
            {defaultAddress ? (
              <AddressLines address={defaultAddress} />
            ) : (
              <div className='grid h-full place-items-center py-6 text-center'>
                <div>
                  <p className='text-sm text-ink-soft'>You have not added a delivery address yet.</p>
                  <Link
                    to='/profile/addresses'
                    className='mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                  >
                    Add an address
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  )
}

export default ProfileOverview
