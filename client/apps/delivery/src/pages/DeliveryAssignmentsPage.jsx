import { Link } from 'react-router-dom'
import { FiMapPin, FiPhone, FiRefreshCw } from 'react-icons/fi'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import { useAssignments } from '../hooks/useAssignments.js'
import {
  ACTIVE_STATUSES,
  NEXT_ACTION,
  STATUS_STYLES
} from '../utils/deliveryStatus.js'

const TITLES = {
  active: {
    eyebrow: 'Route',
    title: 'Assignments',
    subtitle:
      'Jobs near the seller store (city / state / country). First to accept wins, then scan & ship.'
  },
  out_for_delivery: {
    eyebrow: 'Route',
    title: 'Out for delivery',
    subtitle: 'Parcels already with you on the road.'
  }
}

const DeliveryAssignmentsPage = ({ filter = 'active' }) => {
  const { assignments, available, loaded, error, busyId, refresh, accept, advance } =
    useAssignments()
  const copy = TITLES[filter] || TITLES.active

  const mine = assignments.filter(item => {
    if (filter === 'out_for_delivery') return item.status === 'out_for_delivery'
    return ACTIVE_STATUSES.includes(item.status)
  })

  const showPool = filter === 'active'

  return (
    <section className='mx-auto max-w-5xl'>
      <header className='mb-6 flex flex-wrap items-end justify-between gap-4'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
            {copy.eyebrow}
          </p>
          <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>
            {copy.title}
          </h1>
          <p className='mt-2 text-sm text-ink-soft'>{copy.subtitle}</p>
        </div>
        <button
          type='button'
          onClick={refresh}
          className='inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold tracking-wide transition-colors hover:border-ink'
        >
          <FiRefreshCw aria-hidden='true' className='size-4' />
          Refresh
        </button>
      </header>

      {error && (
        <p role='alert' className='mb-4 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {!loaded ? (
        <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
      ) : (
        <div className='grid gap-8'>
          {showPool && (
            <section>
              <h2 className='mb-3 font-display text-lg font-semibold tracking-[-0.02em]'>
                Open nearby ({available.length})
              </h2>
              {available.length === 0 ? (
                <div className='border border-line bg-white px-6 py-10 text-center text-sm text-ink-soft'>
                  No open jobs matching your city, state and country right now. When a seller in
                  your area prepares a label, the job appears for the first delivery partner to
                  accept.
                </div>
              ) : (
                <ul className='grid gap-3'>
                  {available.map(item => {
                    const style = STATUS_STYLES.open

                    return (
                      <li key={item.id} className='border border-clay/30 bg-white p-5 sm:p-6'>
                        <div className='flex flex-wrap items-start justify-between gap-4'>
                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-3'>
                              <Link
                                to={`${DELIVERY_BASE_PATH}/assignments/${item.id}`}
                                className='truncate text-sm font-semibold hover:text-clay'
                              >
                                {item.orderNumber}
                              </Link>
                              <StatusPill {...style}>{style.label}</StatusPill>
                            </div>
                            <p className='mt-2 text-sm font-medium'>{item.customer.name}</p>
                            <p className='mt-1 flex items-start gap-2 text-[13px] text-ink-soft'>
                              <FiMapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0' />
                              Pickup:{' '}
                              {[item.seller?.storeName, item.seller?.city, item.seller?.state, item.seller?.country]
                                .filter(Boolean)
                                .join(' · ') || 'Seller store'}
                            </p>
                            <p className='mt-1 text-[13px] text-ink-soft'>
                              Drop: {item.customer.addressLine1}, {item.customer.city}
                              {item.customer.state ? `, ${item.customer.state}` : ''}
                            </p>
                            <p className='mt-2 text-xs text-ink-soft'>
                              Est. by {formatEstimatedDelivery(item)}
                              {item.codPaise > 0 && <> · COD {formatPrice(item.codPaise)}</>}
                              <> · {item.packageCount} package{item.packageCount === 1 ? '' : 's'}</>
                            </p>
                          </div>

                          <div className='flex flex-wrap gap-2'>
                            <Link
                              to={`${DELIVERY_BASE_PATH}/assignments/${item.id}`}
                              className='inline-flex min-h-11 items-center border border-line px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
                            >
                              Details
                            </Link>
                            <button
                              type='button'
                              disabled={busyId === item.id}
                              onClick={() => accept(item.id)}
                              className='inline-flex min-h-11 items-center bg-ink px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
                            >
                              {busyId === item.id ? 'Accepting…' : 'Accept first'}
                            </button>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )}

          <section>
            {showPool && (
              <h2 className='mb-3 font-display text-lg font-semibold tracking-[-0.02em]'>
                Your route ({mine.length})
              </h2>
            )}
            {mine.length === 0 ? (
              <div className='border border-line bg-white px-6 py-16 text-center'>
                <p className='text-sm font-medium'>Nothing on your route</p>
                <p className='mt-1 text-sm text-ink-soft'>
                  Accept an open job above to claim it before someone else does.
                </p>
              </div>
            ) : (
              <ul className='grid gap-3'>
                {mine.map(item => {
                  const style = STATUS_STYLES[item.status] || STATUS_STYLES.assigned
                  const action = NEXT_ACTION[item.status]
                  // Out for delivery is offered only after the label was scanned as shipped
                  const needsScan = item.status === 'assigned' && item.orderStatus !== 'shipped'

                  return (
                    <li key={item.id} className='border border-line bg-white p-5 sm:p-6'>
                      <div className='flex flex-wrap items-start justify-between gap-4'>
                        <div className='min-w-0'>
                          <div className='flex flex-wrap items-center gap-3'>
                            <Link
                              to={`${DELIVERY_BASE_PATH}/assignments/${item.id}`}
                              className='truncate text-sm font-semibold hover:text-clay'
                            >
                              {item.orderNumber}
                            </Link>
                            <StatusPill {...style}>{style.label}</StatusPill>
                          </div>
                          <p className='mt-2 text-sm font-medium'>{item.customer.name}</p>
                          <p className='mt-1 flex items-start gap-2 text-[13px] text-ink-soft'>
                            <FiMapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0' />
                            {item.customer.addressLine1}, {item.customer.city}{' '}
                            {item.customer.postalCode}
                          </p>
                          <p className='mt-1 flex items-center gap-2 text-[13px] text-ink-soft'>
                            <FiPhone aria-hidden='true' className='size-3.5 shrink-0' />
                            {item.customer.phone}
                          </p>
                          <p className='mt-2 text-xs text-ink-soft'>
                            Est. by {formatEstimatedDelivery(item)}
                            {item.codPaise > 0 && <> · COD {formatPrice(item.codPaise)}</>}
                            <> · {item.packageCount} package{item.packageCount === 1 ? '' : 's'}</>
                          </p>
                        </div>

                        <div className='flex flex-wrap gap-2'>
                          <Link
                            to={`${DELIVERY_BASE_PATH}/assignments/${item.id}`}
                            className='inline-flex min-h-11 items-center border border-line px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
                          >
                            Details
                          </Link>
                          {needsScan && (
                            <Link
                              to={`${DELIVERY_BASE_PATH}/scan`}
                              className='inline-flex min-h-11 items-center bg-ink px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
                            >
                              Scan label
                            </Link>
                          )}
                          {action && !needsScan && (
                            <button
                              type='button'
                              disabled={busyId === item.id}
                              onClick={() => advance(item, action.next)}
                              className='inline-flex min-h-11 items-center bg-ink px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
                            >
                              {busyId === item.id ? 'Updating…' : action.label}
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default DeliveryAssignmentsPage
