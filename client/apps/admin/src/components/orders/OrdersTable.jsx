import { Fragment, useState } from 'react'
import { FiChevronDown } from 'react-icons/fi'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { formatMoney } from '../../utils/formatters.js'
import { paymentOf, statusOf } from '../../utils/orders.js'
import EmptyState from '../dashboard/EmptyState.jsx'

const dateTime = value =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const thClass = 'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

// Click a row to see the items, the delivery address and the money breakdown
const OrderDetail = ({ order }) => {
  const address = order.shippingAddress

  return (
    <div className='grid gap-6 bg-ivory/60 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]'>
      <div>
        <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>Items</p>
        <ul className='mt-3 divide-y divide-line border border-line bg-white'>
          {order.items.map(item => (
            <li key={item._id} className='flex items-center justify-between gap-4 px-4 py-3 text-sm'>
              <span className='min-w-0'>
                <span className='block truncate font-medium'>{item.productName}</span>
                <span className='text-xs text-ink-soft'>{[item.name, `Qty ${item.quantity}`].filter(Boolean).join(' · ')}</span>
              </span>
              <span className='shrink-0 tabular-nums'>{formatMoney(item.lineTotalPaise)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>Deliver to</p>
        <address className='mt-3 text-sm not-italic leading-relaxed'>
          <strong>{address.fullName}</strong>
          <br />
          {[address.addressLine1, address.addressLine2].filter(Boolean).join(', ')}
          <br />
          {address.city}, {address.state} {address.postalCode}
          <br />
          {address.country}
          <br />
          <span className='text-ink-soft'>{address.phone}</span>
        </address>
      </div>

      <div>
        <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>Payment</p>
        <dl className='mt-3 grid gap-1.5 text-sm'>
          <div className='flex justify-between'><dt className='text-ink-soft'>Subtotal</dt><dd className='tabular-nums'>{formatMoney(order.subtotalPaise)}</dd></div>
          <div className='flex justify-between'><dt className='text-ink-soft'>Shipping</dt><dd className='tabular-nums'>{formatMoney(order.shippingFeePaise)}</dd></div>
          <div className='flex justify-between border-t border-line pt-1.5 font-semibold'><dt>Total</dt><dd className='tabular-nums'>{formatMoney(order.totalPaise)}</dd></div>
        </dl>
      </div>
    </div>
  )
}

const OrdersTable = ({ orders, pagination, loading, onPage }) => {
  const [openId, setOpenId] = useState(null)

  if (!orders.length) return <EmptyState message='No orders match these filters.' />

  const firstRow = (pagination.currentPage - 1) * pagination.limit + 1
  const lastRow = firstRow + orders.length - 1

  return (
    <>
      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[820px] border-collapse text-sm'>
          <thead className='border-b border-line bg-ivory/60'>
            <tr>
              <th className={thClass}>Order</th>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Placed</th>
              <th className={thClass}>Ship to</th>
              <th className={`${thClass} text-right`}>Total</th>
              <th className={thClass}>Payment</th>
              <th className={thClass}>Status</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {orders.map(order => {
              const open = openId === order._id
              const status = statusOf(order.orderStatus)
              const payment = paymentOf(order.paymentStatus)

              return (
                <Fragment key={order._id}>
                  <tr
                    onClick={() => setOpenId(open ? null : order._id)}
                    className={`cursor-pointer transition-colors hover:bg-ivory/60 ${open ? 'bg-ivory/60' : ''}`}
                  >
                    <td data-label='' className='px-4 py-3 font-medium tabular-nums'>
                      <div className='flex items-center justify-between gap-3'>
                        <div>
                          <button
                            type='button'
                            aria-expanded={open}
                            onClick={event => {
                              event.stopPropagation()
                              setOpenId(open ? null : order._id)
                            }}
                            className='text-left outline-none focus-visible:underline'
                          >
                            {order.orderNumber.slice(-10)}
                          </button>
                          <span className='block text-xs font-normal text-ink-soft'>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span>
                        </div>
                        <FiChevronDown aria-hidden='true' className={`size-4 shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
                      </div>
                    </td>
                    <td data-label='Customer' className='px-4 py-3'>
                      <span className='block font-medium'>{order.user?.name || order.shippingAddress.fullName}</span>
                      <span className='block max-w-[200px] truncate text-xs text-ink-soft'>{order.user?.email}</span>
                    </td>
                    <td data-label='Placed' className='px-4 py-3 text-ink-soft lg:whitespace-nowrap'>{dateTime(order.createdAt)}</td>
                    <td data-label='Ship to' className='px-4 py-3 text-ink-soft'>{order.shippingAddress.city}</td>
                    <td data-label='Total' className='px-4 py-3 text-right font-semibold tabular-nums'>{formatMoney(order.totalPaise)}</td>
                    <td data-label='Payment' className='px-4 py-3'><StatusPill pill={payment.pill} dot={payment.dot}>{payment.label}</StatusPill></td>
                    <td data-label='Status' className='px-4 py-3'><StatusPill pill={status.pill} dot={status.dot}>{status.label}</StatusPill></td>
                  </tr>
                  {open && (
                    <tr className='!block !p-0'>
                      <td colSpan={7} className='!p-0 !text-left'>
                        <OrderDetail order={order} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        firstRow={firstRow}
        lastRow={lastRow}
        total={pagination.totalOrders}
        page={pagination.currentPage}
        totalPages={pagination.totalPages}
        hasPrev={pagination.currentPage > 1}
        hasNext={pagination.currentPage < pagination.totalPages}
        disabled={loading}
        onPrev={() => onPage(pagination.currentPage - 1)}
        onNext={() => onPage(pagination.currentPage + 1)}
      />
    </>
  )
}

export default OrdersTable
