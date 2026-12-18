import { useEffect, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiChevronRight, FiPackage } from 'react-icons/fi'
import { getMyOrdersThunk } from '@shared/redux/thunks/orders.thunk.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { FILTERS, STATUS_STYLES, formatPrice } from './orderStatus.js'

const LIMIT = 10

const Orders = () => {
  const dispatch = useDispatch()
  const { orders: allOrders, pagination, loading, error } = useSelector(state => state.orders)
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('all')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    dispatch(getMyOrdersThunk({ page, limit: LIMIT })).then(() => setLoaded(true))
  }, [dispatch, page])

  // An order changed on the server: load the list again
  useLive(() => dispatch(getMyOrdersThunk({ page, limit: LIMIT })))

  // The list is shared with other pages, so wait for this page's own load
  const statuses = FILTERS.find(([key]) => key === filter)[2]
  const orders = (loaded && !error ? allOrders : []).filter(
    order => !statuses || statuses.includes(order.orderStatus)
  )

  const firstRow = pagination ? (pagination.currentPage - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + allOrders.length - 1

  return (
    <div className='grid gap-6'>
      <header className='flex flex-wrap items-end justify-between gap-4 pb-1'>
        <div>
          <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>My orders</h2>
          <p className='mt-2 text-sm text-ink-soft'>Open an order to see its items and track where it is.</p>
        </div>
        <p className='text-sm text-ink-soft'>
          <span className='font-display text-2xl font-semibold tabular-nums text-ink'>
            {loaded && !error ? pagination?.totalOrders ?? 0 : '–'}
          </span>{' '}total orders
        </p>
      </header>

      <div className='flex gap-2 overflow-x-auto pb-1' role='tablist' aria-label='Filter orders'>
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type='button'
            role='tab'
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`shrink-0 rounded-full border px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors ${
              filter === key
                ? 'border-ink bg-ink text-ivory'
                : 'border-line bg-white text-ink-soft hover:border-ink hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
      )}

      {!loaded && (
        <div className='grid gap-3' role='status' aria-label='Loading your orders'>
          {[1, 2, 3].map(n => <div key={n} className='h-24 animate-pulse rounded-2xl border border-line bg-white' />)}
        </div>
      )}

      {loaded && !error && orders.length === 0 && (
        <div className='grid place-items-center gap-3 rounded-2xl border border-dashed border-ink/25 bg-white p-12 text-center'>
          <span className='grid size-14 place-items-center rounded-full bg-ivory'>
            <FiPackage aria-hidden='true' className='size-6 text-clay' />
          </span>
          <p className='text-sm text-ink-soft'>
            {allOrders.length ? 'No orders match this filter on this page.' : 'You have not placed any orders yet.'}
          </p>
          {!allOrders.length && (
            <Link
              to='/collection'
              className='inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
            >
              Start shopping
            </Link>
          )}
        </div>
      )}

      {orders.length > 0 && (
        <ul className='grid gap-3'>
          {orders.map(order => {
            const style = STATUS_STYLES[order.orderStatus] || STATUS_STYLES.pending
            const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)

            return (
              <li key={order._id}>
                <Link
                  to={`/profile/orders/${order._id}`}
                  className='group grid gap-4 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-clay/40 hover:shadow-[0_12px_30px_-24px_rgba(var(--ink-rgb),0.4)] sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-6'
                >
                  <span className='hidden size-12 place-items-center bg-ivory sm:grid'>
                    <FiPackage aria-hidden='true' className='size-5' />
                  </span>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-3'>
                      <p className='truncate text-sm font-semibold'>{order.orderNumber}</p>
                      <StatusPill {...style}>{style.label}</StatusPill>
                    </div>
                    <p className='mt-1.5 truncate text-[13px] text-ink-soft'>
                      {order.items.map(item => item.productName).join(', ')}
                    </p>
                    <p className='mt-1 text-xs text-ink-soft'>
                      {formatDate(order.createdAt)} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      {order.orderStatus !== 'cancelled' &&
                        order.orderStatus !== 'returned' &&
                        order.orderStatus !== 'delivered' && (
                          <> · Est. by {formatEstimatedDelivery(order)}</>
                        )}
                    </p>
                  </div>
                  <div className='flex items-center justify-between gap-4 sm:justify-end'>
                    <p className='font-display text-xl font-semibold tabular-nums'>{formatPrice(order.totalPaise)}</p>
                    <span className='grid size-9 place-items-center rounded-full bg-ivory transition-colors group-hover:bg-ink group-hover:text-ivory'>
                      <FiChevronRight aria-hidden='true' className='size-4' />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {loaded && pagination && pagination.totalOrders > 0 && (
        <div className='overflow-hidden rounded-2xl border border-line bg-white'>
          <Pagination
            firstRow={firstRow}
            lastRow={lastRow}
            total={pagination.totalOrders}
            page={pagination.currentPage}
            totalPages={pagination.totalPages}
            hasPrev={pagination.currentPage > 1}
            hasNext={pagination.currentPage < pagination.totalPages}
            disabled={loading}
            onPrev={() => setPage(page - 1)}
            onNext={() => setPage(page + 1)}
          />
        </div>
      )}
    </div>
  )
}

export default Orders
