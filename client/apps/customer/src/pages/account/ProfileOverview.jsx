import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiChevronRight, FiHeart, FiMapPin, FiShoppingBag } from 'react-icons/fi'
import AddressLines from '../../components/account/AddressLines.jsx'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'

const StatCard = ({ icon: Icon, label, value, to }) => {
  const content = (
    <>
      <span className='grid size-10 place-items-center rounded-full bg-ivory text-ink'>
        <Icon aria-hidden='true' className='size-[18px]' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='font-display text-2xl font-semibold leading-none tabular-nums'>{value}</p>
        <p className='mt-1.5 text-xs text-ink-soft'>{label}</p>
      </div>
      {to && <FiChevronRight aria-hidden='true' className='size-4 text-ink-soft transition-transform group-hover:translate-x-0.5' />}
    </>
  )

  const className = 'group flex items-center gap-4 border border-line bg-white p-5'

  return to ? (
    <Link to={to} className={`${className} transition-colors hover:border-ink`}>{content}</Link>
  ) : (
    <div className={className}>{content}</div>
  )
}

const ProfileOverview = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const addresses = useSelector(state => state.address.items)
  const wishlistCount = useSelector(state => state.wishlist.items.length)
  const bagCount = useSelector(state => state.cart.totalItems)

  useEffect(() => {
    dispatch(getAddressesThunk())
  }, [dispatch])

  const defaultAddress = addresses.find(address => address.isDefault)

  const details = [
    ['Full name', user?.name],
    ['Email address', user?.email],
    ['Account type', user?.role && user.role[0].toUpperCase() + user.role.slice(1)]
  ]

  return (
    <div className='grid gap-6'>
      <div>
        <h2 className='text-xl font-semibold tracking-[-0.02em]'>Overview</h2>
        <p className='mt-1 text-sm text-ink-soft'>A quick look at your account.</p>
      </div>

      <div className='grid gap-4 sm:grid-cols-3'>
        <StatCard icon={FiMapPin} label='Saved addresses' value={addresses.length} to='/profile/addresses' />
        <StatCard icon={FiHeart} label='Wishlist items' value={wishlistCount} />
        <StatCard icon={FiShoppingBag} label='Items in your bag' value={bagCount} />
      </div>

      <div className='grid gap-6 xl:grid-cols-2'>
        <section aria-labelledby='account-details' className='border border-line bg-white'>
          <h3 id='account-details' className='border-b border-line px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Account details
          </h3>
          <dl className='divide-y divide-line px-5'>
            {details.map(([label, value]) => (
              <div key={label} className='grid gap-1 py-4 sm:grid-cols-[130px_1fr]'>
                <dt className='text-xs text-ink-soft'>{label}</dt>
                <dd className='break-words text-sm font-medium'>{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby='default-address' className='flex flex-col border border-line bg-white'>
          <div className='flex items-center justify-between border-b border-line px-5 py-4'>
            <h3 id='default-address' className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
              Default delivery address
            </h3>
            <Link to='/profile/addresses' className='text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 transition-colors hover:text-clay hover:underline'>
              Manage
            </Link>
          </div>
          <div className='flex-1 p-5'>
            {defaultAddress ? (
              <AddressLines address={defaultAddress} />
            ) : (
              <div className='grid h-full place-items-center py-6 text-center'>
                <div>
                  <p className='text-sm text-ink-soft'>You have not added a delivery address yet.</p>
                  <Link
                    to='/profile/addresses'
                    className='mt-4 inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                  >
                    Add an address
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export default ProfileOverview
