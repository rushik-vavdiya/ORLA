import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiChevronLeft, FiChevronRight, FiShoppingCart } from 'react-icons/fi'
import {
  confirmSellerOrderThunk,
  getSellerOrdersThunk,
  processSellerOrderThunk
} from '../../features/orders/redux/orders.thunk.js'

// The seller's own steps for an order: pending -> confirmed -> processing
const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Processing' }
}

// Orders that are over can no longer be moved forward
const CLOSED_ORDERS = ['cancelled', 'returned', 'delivered']

const formatPrice = paise => `₹${(paise / 100).toLocaleString('en-IN')}`

const formatDate = date =>
  new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

const thClass =
  'px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'

const GetAllOrders = () => {
  const dispatch = useDispatch()
  const state = useSelector(state => state.orders)
  const { pagination, loading, error } = state
  const [page, setPage] = useState(1)
  const [loaded, setLoaded] = useState(false) // true once this seller's own list has arrived
  const [message, setMessage] = useState('')

  // The orders list is shared with the customer pages, so ignore it until this seller's list is loaded
  const orders = loaded && !error ? state.orders : []

  useEffect(() => {
    dispatch(getSellerOrdersThunk({ page, limit: 10 })).then(() => setLoaded(true))
  }, [dispatch, page])

  const changeStatus = async (thunk, order) => {
    setMessage('')
    const result = await dispatch(thunk(order._id))

    if (result.error) setMessage(result.payload || 'Something went wrong')
  }

  const hasNext = pagination && pagination.currentPage < pagination.totalPages
  const hasPrev = pagination && pagination.currentPage > 1
  const firstRow = pagination ? (pagination.currentPage - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + orders.length - 1

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiShoppingCart aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>Orders</h2>
            <p className='text-sm text-ink-soft'>Orders that include your products</p>
          </div>
        </div>

        {loaded && pagination && (
          <div className='border border-line bg-ivory px-4 py-2 text-right'>
            <p className='font-display text-xl font-semibold leading-none'>{pagination.totalOrders}</p>
            <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
              Total orders
            </p>
          </div>
        )}
      </header>

      {(error || message) && (
        <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>{message || error}</p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[820px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Order</th>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Items</th>
              <th className={thClass}>Your total</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {orders.map(order => {
              const sellerStatus = order.items[0]?.sellerStatus || 'pending'
              const style = STATUS_STYLES[sellerStatus]
              const isClosed = CLOSED_ORDERS.includes(order.orderStatus)
              const total = order.items.reduce((sum, item) => sum + item.lineTotalPaise, 0)

              return (
                <tr key={order._id} className='align-top transition-colors hover:bg-ivory/60'>
                  <td className='whitespace-nowrap px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{order.orderNumber}</p>
                    <p className='text-[13px] text-ink-soft'>{formatDate(order.createdAt)}</p>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{order.shippingAddress.fullName}</p>
                    <p className='text-[13px] text-ink-soft'>
                      {order.shippingAddress.city}, {order.shippingAddress.state}
                    </p>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <ul className='grid gap-1.5'>
                      {order.items.map(item => (
                        <li key={item._id}>
                          <span className='text-ink-soft'>{item.quantity} ×</span> {item.productName}
                          {item.name && <span className='text-[13px] text-ink-soft'> ({item.name})</span>}
                        </li>
                      ))}
                    </ul>
                  </td>

                  <td className='whitespace-nowrap px-4 py-4 font-medium sm:px-6'>{formatPrice(total)}</td>

                  <td className='px-4 py-4 sm:px-6'>
                    {isClosed ? (
                      <span className='inline-flex rounded-full bg-stone px-3 py-1 text-xs font-medium capitalize text-ink-soft'>
                        {order.orderStatus}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${style.pill}`}
                      >
                        <span aria-hidden='true' className={`size-1.5 rounded-full ${style.dot}`} />
                        {style.label}
                      </span>
                    )}
                  </td>

                  <td className='px-4 py-4 text-right sm:px-6'>
                    {!isClosed && sellerStatus === 'pending' && (
                      <button
                        type='button'
                        onClick={() => changeStatus(confirmSellerOrderThunk, order)}
                        disabled={loading}
                        className='border border-ok/30 px-4 py-2 text-xs font-semibold tracking-wide text-ok transition-colors hover:border-ok hover:bg-ok hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                      >
                        Confirm
                      </button>
                    )}
                    {!isClosed && sellerStatus === 'confirmed' && (
                      <button
                        type='button'
                        onClick={() => changeStatus(processSellerOrderThunk, order)}
                        disabled={loading}
                        className='border border-clay/30 px-4 py-2 text-xs font-semibold tracking-wide text-clay transition-colors hover:border-clay hover:bg-clay hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                      >
                        Start processing
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}

            {!loaded && (
              <tr>
                <td colSpan={6} className='px-6 py-16 text-center text-ink-soft'>
                  Loading orders…
                </td>
              </tr>
            )}

            {loaded && !error && orders.length === 0 && (
              <tr>
                <td colSpan={6} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No orders yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>Orders for your products will appear here.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {loaded && pagination && pagination.totalOrders > 0 && (
        <footer className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-4 py-4 text-sm sm:px-6'>
          <p className='text-ink-soft'>
            Showing <span className='font-medium text-ink'>{firstRow}–{lastRow}</span> of{' '}
            <span className='font-medium text-ink'>{pagination.totalOrders}</span>
          </p>

          {pagination.totalPages > 1 && (
            <div className='flex items-center gap-3'>
              <span className='text-ink-soft'>
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>
              <div className='flex'>
                <button
                  type='button'
                  onClick={() => setPage(page - 1)}
                  disabled={!hasPrev || loading}
                  aria-label='Previous page'
                  className='grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronLeft aria-hidden='true' className='size-4' />
                </button>
                <button
                  type='button'
                  onClick={() => setPage(page + 1)}
                  disabled={!hasNext || loading}
                  aria-label='Next page'
                  className='-ml-px grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronRight aria-hidden='true' className='size-4' />
                </button>
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  )
}

export default GetAllOrders
