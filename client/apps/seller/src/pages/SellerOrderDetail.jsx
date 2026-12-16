import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  FiArrowLeft,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiDownload,
  FiHome,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiSettings,
  FiTruck,
  FiXCircle
} from 'react-icons/fi'
import {
  cancelSellerOrder,
  confirmSellerOrder,
  getSellerOrder,
  getSellerOrderLabel,
  processSellerOrder,
  shipSellerOrder
} from '@shared/api/orders.api.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import Loader from '@shared/components/common/Loader.jsx'
import { formatDate, formatDateTime, getInitials } from '@shared/utils/format.js'
import { estimatedDeliveryLabel } from '@shared/utils/delivery.js'
import { resizedImage } from '@shared/utils/image.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'
import Panel, { cardClass } from '../components/dashboard/Panel.jsx'
import CancelOrderForm from '../components/CancelOrderForm.jsx'
import { SELLER_BASE_PATH } from '../config/navigation.js'

const STEPS = [
  { key: 'pending', label: 'Order placed', icon: FiPackage },
  { key: 'confirmed', label: 'Confirmed', icon: FiCheckCircle },
  { key: 'processing', label: 'Processing', icon: FiSettings },
  { key: 'shipped', label: 'Shipped', icon: FiTruck },
  { key: 'out_for_delivery', label: 'Out for delivery', icon: FiMapPin },
  { key: 'delivered', label: 'Delivered', icon: FiHome }
]

// What the store should understand or do at each step
const NEXT_STEP = {
  pending: 'New order. Confirm it so the customer knows you have it.',
  confirmed: 'Confirmed. Downloading the label marks this order as shipped.',
  processing: 'Being packed. Click Mark as shipped when you hand the parcel over for delivery.',
  shipped: 'The order is on its way.',
  out_for_delivery: 'The order is out for delivery today.',
  delivered: 'The customer has received your products.',
  cancelled: 'Nothing will be sent for your products.',
  returned: 'The customer returned this order.'
}

const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Processing' },
  shipped: { pill: 'bg-ink/10 text-ink', dot: 'bg-ink', label: 'Shipped' },
  out_for_delivery: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Out for delivery' },
  delivered: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Delivered' },
  cancelled: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Cancelled' },
  returned: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft', label: 'Returned' }
}

const PAYMENT_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Not paid yet' },
  paid: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Paid' },
  failed: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Payment failed' },
  refunded: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft', label: 'Refunded' }
}

const primaryClass =
  'min-h-11 bg-ink px-5 text-xs font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'

const errorText = error => error.response?.data?.message || error.message || 'Request failed'

// Where this store's items are now. Older orders saved shipping and delivery
// on the whole order only, so the later of the two counts.
const currentStatus = order => {
  const mine = order.items.filter(item => item.sellerStatus !== 'cancelled')
  if (mine.length === 0) return 'cancelled'
  if (['cancelled', 'returned'].includes(order.orderStatus)) return order.orderStatus

  const own = mine[0].sellerStatus || 'pending'
  const step = key => STEPS.findIndex(item => item.key === key)
  return ['shipped', 'out_for_delivery', 'delivered'].includes(order.orderStatus) && step(order.orderStatus) > step(own)
    ? order.orderStatus
    : own
}

const Tracker = ({ status }) => {
  const stopped = status === 'cancelled' || status === 'returned'
  const reached = stopped ? 0 : STEPS.findIndex(step => step.key === status)

  return (
    <ol className='flex flex-col md:flex-row'>
      {STEPS.map(({ key, label, icon: Icon }, index) => {
        const done = stopped ? index === 0 : index < reached
        const current = !stopped && index === reached
        const muted = stopped && index > 0
        const lineDone = !stopped && index < reached
        const Mark = done ? FiCheck : Icon

        return (
          <li key={key} aria-current={current ? 'step' : undefined} className='relative flex flex-1 items-center gap-3 pb-6 last:pb-0 md:flex-col md:gap-2 md:pb-0 md:text-center'>
            {index < STEPS.length - 1 && (
              <span
                aria-hidden='true'
                className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 md:left-[calc(50%+1.5rem)] md:top-[19px] md:h-0.5 md:w-[calc(100%-3rem)] ${lineDone ? 'bg-ok' : 'bg-stone'}`}
              />
            )}
            {index === STEPS.length - 1 && stopped && (
              <span
                aria-hidden='true'
                className='absolute left-[19px] top-10 hidden h-[calc(100%-2.5rem)] w-0.5 bg-stone md:left-[calc(50%+1.5rem)] md:top-[19px] md:block md:h-0.5 md:w-[calc(100%-3rem)]'
              />
            )}
            <span className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? 'bg-ok text-white' : current ? 'bg-ink text-ivory ring-4 ring-ink/10' : muted ? 'bg-stone/60 text-ink-soft/50' : 'bg-stone text-ink-soft'}`}>
              <Mark aria-hidden='true' className='size-[18px]' />
            </span>
            <span className={`text-xs ${current ? 'font-semibold text-ink' : muted ? 'text-ink-soft/50' : 'text-ink-soft'}`}>{label}</span>
          </li>
        )
      })}

      {stopped && (
        <li aria-current='step' className='relative flex flex-1 items-center gap-3 pb-0 md:flex-col md:gap-2 md:text-center'>
          <span className='grid size-10 shrink-0 place-items-center rounded-full bg-bad text-white ring-4 ring-bad/10'>
            <FiXCircle aria-hidden='true' className='size-[18px]' />
          </span>
          <span className='text-xs font-semibold text-bad'>
            {status === 'returned' ? 'Returned' : 'Cancelled'}
          </span>
        </li>
      )}
    </ol>
  )
}

const Row = ({ label, children }) => (
  <div className='flex items-center justify-between gap-4'>
    <dt className='text-ink-soft'>{label}</dt>
    <dd className='text-right tabular-nums'>{children}</dd>
  </div>
)

const Fact = ({ label, value, note }) => (
  <div className='min-w-0 bg-white px-5 py-4'>
    <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</p>
    <p className='mt-1 truncate font-display text-xl font-semibold tabular-nums'>{value}</p>
    <p className='truncate text-xs text-ink-soft'>{note}</p>
  </div>
)

const contactClass =
  'flex min-h-10 items-center justify-center gap-2 border border-line px-3 text-xs font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-ivory'

const SellerOrderDetail = () => {
  const { orderId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const scanned = searchParams.get('scan') === 'ship' // shows the "Mark as shipped?" popup
  const scanDialog = useRef(null)
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [version, setVersion] = useState(0) // loads the order again after a change
  const [copied, setCopied] = useState('')
  const dialog = useRef(null)

  // The cancel form opens as a popup over the page
  useEffect(() => {
    if (cancelOpen) dialog.current?.showModal()
  }, [cancelOpen])

  const copy = async (name, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(name)
      setTimeout(() => setCopied(''), 2000)
    } catch {
      setCopied('') // copying was not allowed; the text can still be selected
    }
  }

  useEffect(() => {
    let active = true

    getSellerOrder(orderId)
      .then(response => {
        if (active) setOrder(response.data.data)
      })
      .catch(requestError => {
        if (active) setError(errorText(requestError))
      })

    return () => {
      active = false
    }
  }, [orderId, version])

  // Saves the label file first; only then is the order marked as shipped
  const saveLabel = async () => {
    let response

    try {
      response = await getSellerOrderLabel(order._id)
    } catch (requestError) {
      // An error also arrives as a file, so read the message out of it
      const body = await requestError.response?.data?.text?.()
      let message = 'Could not download the label'
      try {
        message = JSON.parse(body).message || message
      } catch {
        // not a readable message; keep the general one
      }
      throw new Error(message)
    }

    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `label-${order.orderNumber}.pdf`
    link.click()
    URL.revokeObjectURL(url)

    // The server moves one step at a time: Processing, then Shipped
    try {
      await processSellerOrder(order._id)
      await shipSellerOrder(order._id)
    } finally {
      // if the second step fails, the page still shows where the order is now
      setVersion(value => value + 1)
    }
  }

  useEffect(() => {
    if (scanned && order) scanDialog.current?.showModal()
  }, [scanned, order])

  // Removes ?scan=ship so a reload does not ask again
  const closeScan = () => setSearchParams({}, { replace: true })

  const markShipped = () =>
    run(async () => {
      await shipSellerOrder(order._id)
      closeScan()
    })

  const run = async request => {
    setSaving(true)
    setError('')

    try {
      await request()
      setCancelOpen(false)
      setVersion(value => value + 1)
    } catch (requestError) {
      setError(errorText(requestError))
    } finally {
      setSaving(false)
    }
  }

  const back = (
    <Link to={`${SELLER_BASE_PATH}/orders`} className='inline-flex items-center gap-2 justify-self-start text-sm font-medium text-ink-soft hover:text-ink'>
      <FiArrowLeft aria-hidden='true' className='size-4' />
      All orders
    </Link>
  )

  if (!order) {
    return (
      <div className='mx-auto grid max-w-[1200px] gap-4'>
        {back}
        {error
          ? <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
          : <Loader label='Loading order…' className='min-h-[300px]' />}
      </div>
    )
  }

  const status = currentStatus(order)
  const address = order.shippingAddress
  const payment = PAYMENT_STYLES[order.paymentStatus] || PAYMENT_STYLES.pending
  const activeItems = order.items.filter(item => item.sellerStatus !== 'cancelled')
  const cancelled = order.items.filter(item => item.sellerStatus === 'cancelled')
  const myTotal = activeItems.reduce((sum, item) => sum + item.lineTotalPaise, 0)
  const quantity = activeItems.reduce((sum, item) => sum + item.quantity, 0)
  const name = order.customer?.name || address.fullName
  const addressText = [address.fullName, address.addressLine1, address.addressLine2, `${address.city}, ${address.state} ${address.postalCode}`, address.country, address.phone]
    .filter(Boolean)
    .join('\n')
  const stopped = status === 'cancelled' || status === 'returned'

  return (
    <div className='mx-auto grid max-w-[1200px] gap-5'>
      {back}

      {error && <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>}

      <section className={`overflow-hidden ${cardClass}`}>
        <header className='flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <StatusPill {...STATUS_STYLES[status]}>{STATUS_STYLES[status].label}</StatusPill>
              <StatusPill {...payment}>{payment.label}</StatusPill>
            </div>
            <div className='mt-3 flex items-center gap-2'>
              <h1 className='break-all font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl'>{order.orderNumber}</h1>
              <button type='button' onClick={() => copy('number', order.orderNumber)} aria-label='Copy order number' title='Copy order number' className='grid size-8 shrink-0 place-items-center text-ink-soft hover:text-ink'>
                {copied === 'number' ? <FiCheck aria-hidden='true' className='size-4 text-ok' /> : <FiCopy aria-hidden='true' className='size-4' />}
              </button>
            </div>
            <p className='mt-1 flex items-center gap-2 text-sm text-ink-soft'>
              <FiClock aria-hidden='true' className='size-3.5' />
              Placed {formatDateTime(order.createdAt)}
            </p>
            {status !== 'cancelled' && status !== 'returned' && (
              <p className='mt-1 text-sm font-medium text-ink'>
                {estimatedDeliveryLabel(order)}
              </p>
            )}
          </div>

          <div className='flex flex-wrap gap-2'>
            {order.canCancel && (
              <button type='button' onClick={() => setCancelOpen(true)} className='min-h-11 border border-bad/40 px-5 text-xs font-semibold uppercase tracking-[0.12em] text-bad transition-colors hover:bg-bad hover:text-white'>
                Cancel order
              </button>
            )}
            {status === 'pending' && (
              <button type='button' disabled={saving} onClick={() => run(() => confirmSellerOrder(order._id))} className={primaryClass}>
                {saving ? 'Saving…' : 'Confirm order'}
              </button>
            )}
            {status === 'confirmed' && (
              <button type='button' disabled={saving} onClick={() => run(saveLabel)} className={`flex items-center gap-2 ${primaryClass}`}>
                <FiDownload aria-hidden='true' className='size-4' />
                {saving ? 'Please wait…' : 'Download label'}
              </button>
            )}
            {status === 'processing' && (
              <button type='button' disabled={saving} onClick={() => setSearchParams({ scan: 'ship' })} className={`flex items-center gap-2 ${primaryClass}`}>
                <FiTruck aria-hidden='true' className='size-4' />
                Mark as shipped
              </button>
            )}
          </div>
        </header>

        {status === 'confirmed' && (
          <p className='-mt-2 px-5 pb-4 text-xs text-ink-soft sm:px-6'>
            Downloading the label marks this order as Shipped. It cannot be downloaded again, or cancelled afterwards.
          </p>
        )}

        {/* gap-px over a line colour draws the dividers at every width */}
        <div className='grid gap-px border-y border-line bg-line sm:grid-cols-2 xl:grid-cols-4'>
          <Fact label='Your total' value={formatPrice(myTotal)} note={`${quantity} ${quantity === 1 ? 'item' : 'items'} to send`} />
          <Fact label='Customer pays' value={formatPrice(order.totalPaise)} note='Whole order, with shipping' />
          <Fact label='Customer' value={name} note={order.customer?.email || address.phone} />
          <Fact label='Delivery to' value={address.city} note={`${address.state}, ${address.country}`} />
        </div>

        <div className='p-5 sm:p-6'>
          <Tracker status={status} />
          <p className={`mt-5 flex items-start gap-2 border-t border-line pt-4 text-sm ${stopped ? 'text-bad' : 'text-ink-soft'}`}>
            {stopped && <FiXCircle aria-hidden='true' className='mt-0.5 size-4 shrink-0' />}
            {NEXT_STEP[status]}
          </p>
          {cancelled.length > 0 && (
            <div className='mt-4 border-l-4 border-bad bg-bad/5 px-4 py-3 text-sm'>
              <p className='font-semibold text-bad'>
                You cancelled {activeItems.length ? `${cancelled.length} of your items` : 'your items'}
                {cancelled[0].cancelledAt && ` on ${formatDate(cancelled[0].cancelledAt)}`}
              </p>
              <p className='mt-1 break-words'>Reason: {cancelled[0].cancelReason || 'Not given'}</p>
            </div>
          )}
        </div>
      </section>

      <div className='grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]'>
        <Panel
          title={`Your products (${order.items.length})`}
          subtitle={order.otherStoreItems > 0 ? `This order also has ${order.otherStoreItems} ${order.otherStoreItems === 1 ? 'product' : 'products'} from other stores` : undefined}
        >
          <ul className='divide-y divide-line'>
            {order.items.map(item => (
              <li key={item._id} className='flex gap-4 p-5'>
                {item.image
                  ? <img src={resizedImage(item.image, 240)} alt='' className={`h-28 w-21 shrink-0 bg-stone object-cover ${item.sellerStatus === 'cancelled' ? 'opacity-50' : ''}`} />
                  : <span aria-hidden='true' className='h-28 w-21 shrink-0 bg-stone' />}
                <div className='flex min-w-0 flex-1 flex-wrap justify-between gap-3'>
                  <div className='min-w-0'>
                    <Link to={`${SELLER_BASE_PATH}/products/${item.product}/edit`} className='font-semibold hover:text-clay'>
                      {item.productName}
                    </Link>
                    <div className='mt-2 flex flex-wrap gap-2 text-xs'>
                      {item.name && <span className='bg-ivory px-2 py-1'>{item.name}</span>}
                      <span className='bg-ivory px-2 py-1'>Qty {item.quantity}</span>
                      {item.sellerStatus === 'cancelled' && <span className='bg-bad/10 px-2 py-1 font-semibold text-bad'>Cancelled</span>}
                    </div>
                    <p className='mt-2 break-all text-xs text-ink-soft'>SKU {item.sku}</p>
                  </div>
                  <div className='text-right'>
                    <p className={`font-semibold tabular-nums ${item.sellerStatus === 'cancelled' ? 'text-ink-soft line-through' : ''}`}>{formatPrice(item.lineTotalPaise)}</p>
                    <p className='mt-1 text-xs text-ink-soft'>{item.quantity} × {formatPrice(item.pricePaise)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <dl className='grid gap-2 border-t border-line bg-ivory/50 p-5 text-sm'>
            <Row label='Your products'>{formatPrice(myTotal)}</Row>
            <Row label='Shipping for the whole order'>{order.shippingFeePaise ? formatPrice(order.shippingFeePaise) : 'Free'}</Row>
            <div className='mt-2 flex items-center justify-between gap-4 border-t border-line pt-3 font-semibold'>
              <dt>Customer pays for the whole order</dt>
              <dd className='font-display text-xl tabular-nums'>{formatPrice(order.totalPaise)}</dd>
            </div>
          </dl>
        </Panel>

        <aside aria-label='Customer and delivery' className={`divide-y divide-line lg:sticky lg:top-24 ${cardClass}`}>
          <div className='p-5'>
            <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Customer</p>
            <div className='mt-3 flex items-center gap-3'>
              <span aria-hidden='true' className='grid size-12 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-ivory'>
                {getInitials(name)}
              </span>
              <div className='min-w-0'>
                <p className='truncate font-semibold'>{name}</p>
                {order.customer?.email && <p className='break-all text-[13px] text-ink-soft'>{order.customer.email}</p>}
                {order.customer?.createdAt && <p className='text-xs text-ink-soft'>Customer since {formatDate(order.customer.createdAt)}</p>}
              </div>
            </div>
          </div>

          <div className='p-5 text-sm leading-relaxed'>
            <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Deliver to</p>
            {status !== 'cancelled' && status !== 'returned' && (
              <p className='mt-3 text-sm font-medium'>{estimatedDeliveryLabel(order)}</p>
            )}
            <address className='mt-3 not-italic'>
              <p className='font-semibold'>{address.fullName}</p>
              <p>{address.addressLine1}</p>
              {address.addressLine2 && <p>{address.addressLine2}</p>}
              <p>{address.city}, {address.state} {address.postalCode}</p>
              <p>{address.country}</p>
              <p className='mt-1 text-ink-soft'>{address.phone}</p>
            </address>
            <button type='button' onClick={() => copy('address', addressText)} className={`mt-4 w-full ${contactClass}`}>
              {copied === 'address' ? <FiCheck aria-hidden='true' className='size-4' /> : <FiCopy aria-hidden='true' className='size-4' />}
              {copied === 'address' ? 'Address copied' : 'Copy address'}
            </button>
          </div>

          <div className='grid grid-cols-2 gap-2 p-5'>
            {order.customer?.email && (
              <a href={`mailto:${order.customer.email}`} className={contactClass}>
                <FiMail aria-hidden='true' className='size-4' />
                Email
              </a>
            )}
            <a href={`tel:${address.phone}`} className={contactClass}>
              <FiPhone aria-hidden='true' className='size-4' />
              Call
            </a>
          </div>
        </aside>
      </div>

      {scanned && (
        <dialog
          ref={scanDialog}
          aria-labelledby='scan-title'
          onClose={closeScan}
          className='m-auto w-[min(420px,calc(100vw-2rem))] border-0 bg-white p-6 text-center text-ink shadow-2xl backdrop:bg-ink/60'
        >
          <FiTruck aria-hidden='true' className='mx-auto size-9 text-clay' />
          <h2 id='scan-title' className='mt-3 font-display text-lg font-semibold'>
            {status === 'processing' ? 'Mark this order as Shipped?' : `Order is ${STATUS_STYLES[status].label}`}
          </h2>
          <p className='mt-1 break-all text-sm text-ink-soft'>{order.orderNumber}</p>
          <p className='mt-3 text-sm'>
            {status === 'processing' && `${quantity} ${quantity === 1 ? 'item' : 'items'} to ${name}, ${address.city}. The customer will see it.`}
            {(status === 'pending' || status === 'confirmed') && 'It is not ready to ship. Confirm the order and download the label first.'}
            {['shipped', 'out_for_delivery', 'delivered'].includes(status) && 'Nothing to do, it was already sent.'}
            {(status === 'cancelled' || status === 'returned') && 'Do not send this parcel.'}
          </p>
          {error && <p role='alert' className='mt-3 text-sm text-bad'>{error}</p>}
          <div className='mt-5 flex justify-center gap-2'>
            {status === 'processing' && (
              <button type='button' disabled={saving} onClick={markShipped} className={primaryClass}>
                {saving ? 'Saving…' : 'Yes, shipped'}
              </button>
            )}
            <button type='button' disabled={saving} onClick={closeScan} className='min-h-11 border border-line px-5 text-xs font-semibold uppercase tracking-[0.12em] hover:border-ink'>
              {status === 'processing' ? 'Not yet' : 'Close'}
            </button>
          </div>
        </dialog>
      )}

      {cancelOpen && (
        <dialog
          ref={dialog}
          aria-label='Cancel your items'
          onClose={() => setCancelOpen(false)}
          onCancel={event => saving && event.preventDefault()}
          className='m-auto w-[min(520px,calc(100vw-2rem))] border-0 bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60'
        >
          <CancelOrderForm
            paid={order.paymentStatus === 'paid'}
            saving={saving}
            error={error}
            onCancel={reason => run(() => cancelSellerOrder(order._id, reason))}
            onClose={() => setCancelOpen(false)}
          />
        </dialog>
      )}
    </div>
  )
}

export default SellerOrderDetail
