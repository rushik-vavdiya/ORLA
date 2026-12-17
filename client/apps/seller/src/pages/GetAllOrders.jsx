import { useCallback, useEffect, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { FiShoppingCart } from 'react-icons/fi'
import {
  confirmSellerOrderThunk,
  getSellerOrdersThunk,
} from '@shared/redux/thunks/orders.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { resizedImage } from '@shared/utils/image.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'

// The seller's own steps for an order: pending -> confirmed -> processing
const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Processing' },
  shipped: { pill: 'bg-ink/10 text-ink', dot: 'bg-ink', label: 'Shipped' },
  out_for_delivery: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Out for delivery' },
  delivered: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Delivered' },
  cancelled: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Cancelled' }
}

// Orders that are over can no longer be moved forward
const CLOSED_ORDERS = ['cancelled', 'returned', 'delivered']


const GetAllOrders = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const state = useSelector(state => state.orders)
  const { pagination, loading, error } = state
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loaded, setLoaded] = useState(false) // true once this seller's own list has arrived
  const [message, setMessage] = useState('')

  // The orders list is shared with the customer pages, so ignore it until this seller's list is loaded
  const orders = loaded && !error ? state.orders : []

  useEffect(() => {
    const params = { page, limit: 10 }
    if (search) params.search = search

    dispatch(getSellerOrdersThunk(params)).then(() => setLoaded(true))
  }, [dispatch, page, search])

  // A new order came in or one changed: load the list again
  useLive(() => {
    const params = { page, limit: 10 }
    if (search) params.search = search

    dispatch(getSellerOrdersThunk(params))
  })

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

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
    <TablePanel
      icon={FiShoppingCart}
      title='Orders'
      description='Orders that include your products'
      count={loaded ? pagination?.totalOrders : null}
      countLabel={search ? 'Matching orders' : 'Total orders'}
    >
      <SearchBox onSearch={handleSearch} placeholder='Search orders or customers' />

      {(error || message) && (
        <PanelError>{message || error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[820px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Order</th>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Product</th>
              <th className={thClass}>Your total</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && orders.length > 0 ? 'opacity-50' : ''}`}>
            {/* Every product has its own row. Confirm and processing still move all
                of an order's products together, so that button shows once. */}
            {orders.flatMap(order => {
              const own = order.items[0]?.sellerStatus || 'pending'
              // Some orders saved shipping on the whole order only
              const sellerStatus = !['cancelled', 'delivered'].includes(own) && ['shipped', 'out_for_delivery'].includes(order.orderStatus) && own !== 'out_for_delivery' ? order.orderStatus : own
              const style = STATUS_STYLES[sellerStatus]
              const isClosed = CLOSED_ORDERS.includes(order.orderStatus) || sellerStatus === 'cancelled'
              const count = order.items.length
              const many = count > 1

              return order.items.map((item, index) => (
                // The whole row opens the order; its buttons and links keep their own job
                <tr
                  key={item._id}
                  onClick={event => {
                    if (!event.target.closest('a, button')) navigate(order._id)
                  }}
                  className='cursor-pointer align-top transition-colors hover:bg-ivory/60'
                >
                  {/* The coloured edge marks rows that belong to one order */}
                  <td data-label='Order' className={`whitespace-nowrap px-4 py-4 sm:px-6 ${many ? 'border-l-2 border-l-clay' : ''}`}>
                    <Link to={order._id} className='font-medium underline-offset-4 hover:text-clay hover:underline'>{order.orderNumber}</Link>
                    <p className='text-[13px] text-ink-soft'>{formatDate(order.createdAt)}</p>
                    {sellerStatus !== 'cancelled' &&
                      order.orderStatus !== 'cancelled' &&
                      order.orderStatus !== 'returned' &&
                      order.orderStatus !== 'delivered' && (
                        <p className='text-[13px] text-ink-soft'>
                          Est. by {formatEstimatedDelivery(order)}
                        </p>
                      )}
                    {many && <p className='text-xs font-semibold text-clay'>Product {index + 1} of {count}</p>}
                  </td>

                  <td data-label='Customer' className='px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{order.shippingAddress.fullName}</p>
                    <p className='text-[13px] text-ink-soft'>
                      {order.shippingAddress.city}, {order.shippingAddress.state}
                    </p>
                  </td>

                  <td data-label='Product' data-wide className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3'>
                      {item.image ? (
                        <img loading='lazy' src={resizedImage(item.image, 120)} alt='' className='h-16 w-12 shrink-0 bg-stone object-cover' />
                      ) : (
                        <span aria-hidden='true' className='h-16 w-12 shrink-0 bg-stone' />
                      )}
                      <div className='min-w-0'>
                        <p className='font-medium'>{item.productName}</p>
                        <p className='text-[13px] text-ink-soft'>
                          {item.name ? `${item.name} · ` : ''}Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td data-label='Your total' className='whitespace-nowrap px-4 py-4 font-medium sm:px-6'>{formatPrice(item.lineTotalPaise)}</td>

                  <td data-label='Status' data-end className='px-4 py-4 sm:px-6'>
                    {isClosed ? (
                      <span className='inline-flex rounded-full bg-stone px-3 py-1 text-xs font-medium capitalize text-ink-soft'>
                        {sellerStatus === 'cancelled' ? 'cancelled' : order.orderStatus}
                      </span>
                    ) : (
                      <StatusPill {...style}>{style.label}</StatusPill>
                    )}
                  </td>

                  <td data-label='' className='px-4 py-4 text-right sm:px-6'>
                    {!isClosed && index === 0 && sellerStatus === 'pending' && (
                      <button
                        type='button'
                        onClick={() => changeStatus(confirmSellerOrderThunk, order)}
                        disabled={loading}
                        className='border border-ok/30 px-4 py-2 text-xs font-semibold tracking-wide text-ok transition-colors hover:border-ok hover:bg-ok hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                      >
                        {many ? `Confirm all ${count}` : 'Confirm'}
                      </button>
                    )}
                    {!isClosed && index === 0 && ['confirmed', 'processing', 'shipped'].includes(sellerStatus) && (
                      <Link
                        to={order._id}
                        className='inline-block border border-clay/30 px-4 py-2 text-xs font-semibold tracking-wide text-clay transition-colors hover:border-clay hover:bg-clay hover:text-white'
                      >
                        Get label
                      </Link>
                    )}
                    {!isClosed && index > 0 && ['pending', 'confirmed'].includes(sellerStatus) && (
                      <span className='text-xs text-ink-soft'>Moves with product 1</span>
                    )}
                  </td>
                </tr>
              ))
            })}

            {!loaded && (
              <TableSkeleton columns={['text', 'text', 'avatar', 'line', 'pill', 'button']} label='Loading orders…' />
            )}

            {loaded && !error && orders.length === 0 && (
              <TableMessage colSpan={6} title={search ? 'No matching orders' : 'No orders yet'} hint={search ? 'Try another order number, customer or product.' : 'Orders for your products will appear here.'} />
            )}
          </tbody>
        </table>
      </div>

      {loaded && pagination && pagination.totalOrders > 0 && (
        <Pagination
          firstRow={firstRow}
          lastRow={lastRow}
          total={pagination.totalOrders}
          page={pagination.currentPage}
          totalPages={pagination.totalPages}
          hasPrev={hasPrev}
          hasNext={hasNext}
          disabled={loading}
          onPrev={() => setPage(page - 1)}
          onNext={() => setPage(page + 1)}
        />
      )}
    </TablePanel>
  )
}

export default GetAllOrders
