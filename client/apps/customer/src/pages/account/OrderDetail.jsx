import { useEffect, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft, FiCheck, FiMapPin, FiX } from 'react-icons/fi'
import { cancelOrderThunk, getOrderByIdThunk } from '@shared/redux/thunks/orders.thunk.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { formatDateTime } from '@shared/utils/format.js'
import { estimatedDeliveryLabel } from '@shared/utils/delivery.js'
import { payOrderWithRazorpay } from '@shared/utils/payOrder.js'
import { CANCELLABLE, STATUS_STYLES, TRACK_STEPS, formatPrice } from './orderStatus.js'

const Card = ({ title, children }) => (
  <section className='overflow-hidden rounded-2xl border border-line bg-white'>
    <h3 className='border-b border-line px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
      {title}
    </h3>
    {children}
  </section>
)

const Tracker = ({ status }) => {
  const stopped = status === 'cancelled' || status === 'returned'
  const current = stopped ? 0 : TRACK_STEPS.findIndex(([key]) => key === status)
  const columns = stopped ? TRACK_STEPS.length + 1 : TRACK_STEPS.length

  return (
    <div>
      <ol className='grid gap-0 p-5' style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {TRACK_STEPS.map(([key, label], index) => {
          const done = stopped
            ? index === 0
            : index < current || status === 'delivered'
          const active = !stopped && index === current && status !== 'delivered'
          const muted = stopped && index > 0
          const lineDone = !stopped && (index < current || status === 'delivered')

          return (
            <li
              key={key}
              className='relative flex gap-3 pb-6 last:pb-0 max-sm:col-span-full sm:flex-col sm:gap-2 sm:pb-0'
            >
              {index < TRACK_STEPS.length - 1 && (
                <span
                  aria-hidden='true'
                  className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px sm:left-7 sm:top-[13px] sm:h-px sm:w-[calc(100%-1.75rem)] ${
                    lineDone ? 'bg-ok' : 'bg-line'
                  }`}
                />
              )}
              {index === TRACK_STEPS.length - 1 && stopped && (
                <span
                  aria-hidden='true'
                  className='absolute left-[13px] top-7 hidden h-[calc(100%-1.75rem)] w-px bg-line sm:left-7 sm:top-[13px] sm:block sm:h-px sm:w-[calc(100%-1.75rem)]'
                />
              )}
              <span
                className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-xs ${
                  done
                    ? 'border-ok bg-ok text-white'
                    : active
                      ? 'border-clay bg-clay text-white'
                      : muted
                        ? 'border-line bg-ivory text-ink-soft/50'
                        : 'border-line bg-white text-ink-soft'
                }`}
              >
                {done ? <FiCheck aria-hidden='true' className='size-3.5' /> : index + 1}
              </span>
              <span
                className={`pt-1 text-[13px] sm:pt-0 ${
                  active ? 'font-semibold' : done ? '' : muted ? 'text-ink-soft/50' : 'text-ink-soft'
                }`}
              >
                {label}
                {active && <span className='sr-only'> (current step)</span>}
              </span>
            </li>
          )
        })}

        {stopped && (
          <li className='relative flex gap-3 pb-0 max-sm:col-span-full sm:flex-col sm:gap-2'>
            <span
              className='relative z-10 grid size-7 shrink-0 place-items-center rounded-full border border-bad bg-bad text-white'
              aria-current='step'
            >
              <FiX aria-hidden='true' className='size-3.5' />
            </span>
            <span className='pt-1 text-[13px] font-semibold text-bad sm:pt-0'>
              {status === 'returned' ? 'Returned' : 'Cancelled'}
              <span className='sr-only'> (current step)</span>
            </span>
          </li>
        )}
      </ol>

      {stopped && (
        <p className='border-t border-line px-5 py-4 text-sm text-ink-soft'>
          This order was {status}.
          {status === 'cancelled' && ' Any stock was released and nothing more will happen.'}
        </p>
      )}
    </div>
  )
}

const OrderDetail = () => {
  const { orderId } = useParams()
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const { order: stored, loading, error } = useSelector(state => state.orders)
  const [loaded, setLoaded] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    setLoaded(false)
    dispatch(getOrderByIdThunk(orderId)).then(() => setLoaded(true))
  }, [dispatch, orderId])

  // The order moved on (confirmed, shipped, delivered ...): load it again
  useLive(() => dispatch(getOrderByIdThunk(orderId)))

  // The slice keeps one shared order, so make sure it is the one in the address bar
  const order = loaded && stored?._id === orderId ? stored : null

  const handleCancel = async () => {
    setMessage('')
    const result = await dispatch(cancelOrderThunk(orderId))
    setConfirming(false)
    if (result.error) setMessage(result.payload || 'Could not cancel this order')
  }

  const handlePay = async () => {
    setPaying(true)
    setMessage('')

    try {
      await payOrderWithRazorpay(orderId, { name: user?.name, email: user?.email })
      await dispatch(getOrderByIdThunk(orderId))
    } catch (requestError) {
      if (requestError.message !== 'Payment cancelled') {
        setMessage(
          requestError.response?.data?.message ||
            requestError.message ||
            'Payment failed'
        )
      }
    } finally {
      setPaying(false)
    }
  }

  const back = (
    <Link to='/profile/orders' className='inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] hover:text-clay'>
      <FiArrowLeft aria-hidden='true' className='size-4' /> All orders
    </Link>
  )

  if (!loaded) return <p className='text-sm text-ink-soft'>Loading order…</p>

  if (!order) {
    return (
      <div className='grid gap-4'>
        {back}
        <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error || 'Order not found'}
        </p>
      </div>
    )
  }

  const style = STATUS_STYLES[order.orderStatus] || STATUS_STYLES.pending
  const address = order.shippingAddress
  // Once a store has sent something, the order can no longer be cancelled
  const canCancel =
    CANCELLABLE.includes(order.orderStatus) &&
    !order.items.some(item => ['shipped', 'out_for_delivery', 'delivered'].includes(item.sellerStatus))

  return (
    <div className='grid gap-6'>
      {back}

      <header className='flex flex-wrap items-start justify-between gap-5 pb-1'>
        <div className='min-w-0'>
          <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-clay'>Order</p>
          <h2 className='mt-1 break-all font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>{order.orderNumber}</h2>
          <p className='mt-2 text-sm text-ink-soft'>Placed on {formatDateTime(order.createdAt)}</p>
          {order.orderStatus !== 'cancelled' && order.orderStatus !== 'returned' && (
            <p className='mt-1 text-sm font-medium text-ink'>
              {estimatedDeliveryLabel(order)}
            </p>
          )}
        </div>
        <div className='text-right'>
          <StatusPill {...style}>{style.label}</StatusPill>
          <p className='mt-3 font-display text-2xl font-semibold leading-none tabular-nums'>{formatPrice(order.totalPaise)}</p>
        </div>
      </header>

      {message && (
        <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{message}</p>
      )}

      <Card title='Order tracking'>
        <Tracker status={order.orderStatus} />
      </Card>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'>
        <Card title={`Items (${order.items.length})`}>
          <ul className='divide-y divide-line px-5'>
            {order.items.map(item => (
              <li key={item._id} className='flex items-start justify-between gap-4 py-4'>
                <div className='min-w-0'>
                  <Link to={`/products/${item.product}`} className='text-sm font-medium hover:text-clay'>
                    {item.productName}
                  </Link>
                  {item.name && <p className='mt-0.5 text-[13px] text-ink-soft'>{item.name}</p>}
                  <p className='mt-0.5 text-xs text-ink-soft'>
                    {item.quantity} × {formatPrice(item.pricePaise)}
                  </p>
                  {item.sellerStatus === 'cancelled' && (
                    <p className='mt-1 break-words text-xs font-medium text-bad'>
                      Cancelled by the store{item.cancelReason ? `: ${item.cancelReason}` : ''}
                    </p>
                  )}
                </div>
                <p className='shrink-0 text-sm font-semibold tabular-nums'>{formatPrice(item.lineTotalPaise)}</p>
              </li>
            ))}
          </ul>
        </Card>

        <div className='grid content-start gap-6'>
          <Card title='Payment summary'>
            <dl className='grid gap-3 p-5 text-sm'>
              <div className='flex justify-between'>
                <dt className='text-ink-soft'>Subtotal</dt>
                <dd className='tabular-nums'>{formatPrice(order.subtotalPaise)}</dd>
              </div>
              <div className='flex justify-between'>
                <dt className='text-ink-soft'>Shipping</dt>
                <dd className='tabular-nums'>{order.shippingFeePaise ? formatPrice(order.shippingFeePaise) : 'Free'}</dd>
              </div>
              <div className='flex justify-between border-t border-line pt-3 font-semibold'>
                <dt>Total</dt>
                <dd className='tabular-nums'>{formatPrice(order.totalPaise)}</dd>
              </div>
              <div className='flex justify-between'>
                <dt className='text-ink-soft'>Payment</dt>
                <dd className='capitalize'>{order.paymentStatus}</dd>
              </div>
              {order.paymentStatus === 'pending' &&
                order.orderStatus !== 'cancelled' &&
                order.orderStatus !== 'returned' && (
                  <button
                    type='button'
                    disabled={paying || loading}
                    onClick={handlePay}
                    className='mt-2 min-h-11 w-full rounded-full bg-ink text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
                  >
                    {paying ? 'Opening Razorpay…' : 'Pay with Razorpay'}
                  </button>
                )}
              {order.paymentStatus === 'paid' && (
                <Link
                  to='/profile/payments'
                  className='mt-2 inline-flex text-sm font-semibold text-clay hover:underline'
                >
                  View payment history
                </Link>
              )}
            </dl>
          </Card>

          <Card title='Delivery'>
            {order.orderStatus !== 'cancelled' && order.orderStatus !== 'returned' && (
              <p className='border-b border-line px-5 py-4 text-sm font-medium'>
                {estimatedDeliveryLabel(order)}
              </p>
            )}
            <div className='flex gap-3 p-5 text-sm leading-relaxed'>
              <FiMapPin aria-hidden='true' className='mt-1 size-4 shrink-0 text-ink-soft' />
              <address className='not-italic'>
                <p className='font-medium'>{address.fullName}</p>
                <p>{address.addressLine1}</p>
                {address.addressLine2 && <p>{address.addressLine2}</p>}
                <p>{address.city}, {address.state} {address.postalCode}</p>
                <p>{address.country}</p>
                <p className='mt-1 text-ink-soft'>{address.phone}</p>
              </address>
            </div>
          </Card>
        </div>
      </div>

      {canCancel && (
        <div className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5'>
          <p className='text-sm text-ink-soft'>
            Changed your mind? You can cancel until the order has shipped.
          </p>
          {confirming ? (
            <div className='flex gap-2'>
              <button
                type='button'
                onClick={handleCancel}
                disabled={loading}
                className='min-h-11 bg-bad px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-60'
              >
                {loading ? 'Cancelling…' : 'Yes, cancel order'}
              </button>
              <button
                type='button'
                onClick={() => setConfirming(false)}
                className='min-h-11 border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.14em] hover:border-ink'
              >
                Keep order
              </button>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => setConfirming(true)}
              className='min-h-11 border border-bad/40 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-bad transition-colors hover:bg-bad hover:text-white'
            >
              Cancel order
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default OrderDetail
