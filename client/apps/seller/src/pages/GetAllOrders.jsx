import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiShoppingCart } from 'react-icons/fi'
import {
  confirmSellerOrderThunk,
  getSellerOrdersThunk,
  processSellerOrderThunk
} from '@shared/redux/thunks/orders.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'

// The seller's own steps for an order: pending -> confirmed -> processing
const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Processing' }
}

// Orders that are over can no longer be moved forward
const CLOSED_ORDERS = ['cancelled', 'returned', 'delivered']

const formatPrice = paise => `₹${(paise / 100).toLocaleString('en-IN')}`

const GetAllOrders = () => {
  const dispatch = useDispatch()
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
      <SearchBox onSearch={handleSearch} placeholder='Search by order number, customer or product' />

      {(error || message) && (
        <PanelError>{message || error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[820px] text-left text-sm'>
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
                  <td data-label='Order' className='whitespace-nowrap px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{order.orderNumber}</p>
                    <p className='text-[13px] text-ink-soft'>{formatDate(order.createdAt)}</p>
                  </td>

                  <td data-label='Customer' className='px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{order.shippingAddress.fullName}</p>
                    <p className='text-[13px] text-ink-soft'>
                      {order.shippingAddress.city}, {order.shippingAddress.state}
                    </p>
                  </td>

                  <td data-label='Items' data-wide className='px-4 py-4 sm:px-6'>
                    <ul className='grid gap-1.5'>
                      {order.items.map(item => (
                        <li key={item._id}>
                          <span className='text-ink-soft'>{item.quantity} ×</span> {item.productName}
                          {item.name && <span className='text-[13px] text-ink-soft'> ({item.name})</span>}
                        </li>
                      ))}
                    </ul>
                  </td>

                  <td data-label='Your total' className='whitespace-nowrap px-4 py-4 font-medium sm:px-6'>{formatPrice(total)}</td>

                  <td data-label='Status' data-end className='px-4 py-4 sm:px-6'>
                    {isClosed ? (
                      <span className='inline-flex rounded-full bg-stone px-3 py-1 text-xs font-medium capitalize text-ink-soft'>
                        {order.orderStatus}
                      </span>
                    ) : (
                      <StatusPill {...style}>{style.label}</StatusPill>
                    )}
                  </td>

                  <td data-label='' className='px-4 py-4 text-right sm:px-6'>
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
              <TableMessage colSpan={6}>Loading orders…</TableMessage>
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
