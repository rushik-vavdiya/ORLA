import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  FiArrowLeft,
  FiCheckCircle,
  FiMapPin,
  FiPackage,
  FiTruck,
  FiXCircle
} from 'react-icons/fi'
import { useLive } from '@shared/hooks/useLive.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { acceptAssignment } from '@shared/api/delivery.api.js'
import {
  completeDeliveryOrder,
  getDeliveryOrder,
  shipDeliveryOrder,
  startDeliveryOrder
} from '@shared/api/orders.api.js'
import { formatDateTime } from '@shared/utils/format.js'
import { estimatedDeliveryLabel } from '@shared/utils/delivery.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'
import Panel from '../components/dashboard/Panel.jsx'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import ShippedConfirm from '../components/ShippedConfirm.jsx'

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

const DeliveryScanResultPage = () => {
  const { orderId } = useParams()
  // true after scanning the barcode; a QR scan only shows the order
  const byBarcode = Boolean(useLocation().state?.byBarcode)
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notNow, setNotNow] = useState(false) // the rider closed the popup

  const load = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getDeliveryOrder(orderId)
      setOrder(response.data.data)
    } catch (requestError) {
      setOrder(null)
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not load this order'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  // Shipped / out for delivery / delivered from this or another screen
  useLive(load)

  const run = async action => {
    setSaving(true)
    setError('')

    try {
      const response = await action(orderId)
      setOrder(response.data.data)
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not update delivery status'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
  }

  if (!order) {
    return (
      <div className='mx-auto grid max-w-lg gap-4'>
        <Link
          to={`${DELIVERY_BASE_PATH}/scan`}
          className='inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] hover:text-clay'
        >
          <FiArrowLeft aria-hidden='true' className='size-4' /> Scan again
        </Link>
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error || 'Order not found'}
        </p>
      </div>
    )
  }

  const style = STATUS_STYLES[order.orderStatus] || STATUS_STYLES.pending
  const address = order.shippingAddress

  return (
    <div className='mx-auto grid max-w-3xl gap-6'>
      <Link
        to={`${DELIVERY_BASE_PATH}/scan`}
        className='inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] hover:text-clay'
      >
        <FiArrowLeft aria-hidden='true' className='size-4' /> Scan another
      </Link>

      <header className='border border-line bg-white p-5 sm:p-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <StatusPill {...style}>{style.label}</StatusPill>
            <h1 className='mt-3 break-all font-display text-2xl font-semibold tracking-[-0.02em]'>
              {order.orderNumber}
            </h1>
            <p className='mt-2 text-sm text-ink-soft'>
              Placed {formatDateTime(order.createdAt)}
            </p>
            {!order.isCancelled && (
              <p className='mt-1 text-sm font-medium'>{estimatedDeliveryLabel(order)}</p>
            )}
          </div>
          <p className='font-display text-2xl font-semibold tabular-nums'>
            {formatPrice(order.totalPaise)}
          </p>
        </div>
      </header>

      {/* Shipped or not — main answer after scan */}
      <section
        className={`border p-5 sm:p-6 ${
          order.isShipped
            ? 'border-ok/30 bg-ok/5'
            : 'border-warn/30 bg-warn/5'
        }`}
      >
        <div className='flex items-start gap-3'>
          {order.isShipped ? (
            <FiCheckCircle aria-hidden='true' className='mt-0.5 size-6 shrink-0 text-ok' />
          ) : (
            <FiXCircle aria-hidden='true' className='mt-0.5 size-6 shrink-0 text-warn' />
          )}
          <div>
            <h2 className='font-display text-xl font-semibold tracking-[-0.02em]'>
              {!byBarcode && !order.isCancelled && !order.isDelivered
                ? 'Order details only'
                : order.isCancelled
                ? 'Order cancelled'
                : order.isDelivered
                ? 'Already delivered'
                : order.isShipped
                  ? 'Shipped — ready for delivery'
                  : order.canMarkShipped
                    ? 'Ready to be marked shipped'
                    : 'Not shipped yet'}
            </h2>
            <p className='mt-1 text-sm text-ink-soft'>
              {!byBarcode && !order.isCancelled && !order.isDelivered
                ? 'Scan the barcode on the sticker to change the status.'
                : order.isCancelled
                ? 'Do not deliver this parcel.'
                : order.isDelivered
                ? 'This parcel is complete. No further action needed.'
                : order.canMarkShipped
                  ? 'You have the parcel? Confirm that it is shipped.'
                  : order.canAcceptAssignment
                  ? 'Open in your area — accept first to claim this delivery.'
                  : order.isMyAssignment
                    ? 'You accepted this job. Continue delivery when ready.'
                    : order.assignmentStatus && order.assignmentStatus !== 'open'
                      ? 'Another delivery partner already accepted this order.'
                      : order.isShipped
                        ? 'Shipped, but not open for your city/state yet.'
                        : 'Wait until every store has downloaded its label.'}
            </p>
          </div>
        </div>

        {byBarcode && (
          <div className='mt-5 flex flex-wrap gap-2'>
            {order.canMarkShipped && (
              <button
                type='button'
                disabled={saving}
                onClick={() => setNotNow(false)}
                className='inline-flex min-h-11 items-center gap-2 bg-ok px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:opacity-90 disabled:opacity-60'
              >
                <FiTruck aria-hidden='true' className='size-4' />
                Mark as shipped
              </button>
            )}
            {order.canAcceptAssignment && order.assignmentId && (
              <button
                type='button'
                disabled={saving}
                onClick={async () => {
                  setSaving(true)
                  setError('')
                  try {
                    await acceptAssignment(order.assignmentId)
                    await load()
                  } catch (requestError) {
                    setError(
                      requestError.response?.data?.message ||
                        requestError.message ||
                        'Could not accept this job'
                    )
                  } finally {
                    setSaving(false)
                  }
                }}
                className='inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
              >
                {saving ? 'Accepting…' : 'Accept first'}
              </button>
            )}
            {order.canStartDelivery && (
              <button
                type='button'
                disabled={saving}
                onClick={() => run(startDeliveryOrder)}
                className='inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
              >
                <FiTruck aria-hidden='true' className='size-4' />
                {saving ? 'Updating…' : 'Start out for delivery'}
              </button>
            )}
            {order.canMarkDelivered && (
              <button
                type='button'
                disabled={saving}
                onClick={() => run(completeDeliveryOrder)}
                className='inline-flex min-h-11 items-center gap-2 bg-ok px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:opacity-90 disabled:opacity-60'
              >
                <FiCheckCircle aria-hidden='true' className='size-4' />
                {saving ? 'Updating…' : 'Mark delivered'}
              </button>
            )}
          </div>
        )}
      </section>

      {byBarcode && order.canMarkShipped && !notNow && (
        <ShippedConfirm
          order={order}
          saving={saving}
          error={error}
          onYes={() => run(shipDeliveryOrder)}
          onClose={() => setNotNow(true)}
        />
      )}

      {error && (
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='grid gap-6 lg:grid-cols-2'>
        <Panel title={`Items (${order.items?.length || 0})`}>
          <ul className='divide-y divide-line'>
            {(order.items || []).map(item => (
              <li key={item._id} className='flex gap-3 px-5 py-4 text-sm'>
                <FiPackage aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-ink-soft' />
                <div>
                  <p className='font-medium'>{item.productName}</p>
                  {item.name && <p className='text-[13px] text-ink-soft'>{item.name}</p>}
                  <p className='text-xs text-ink-soft'>Qty {item.quantity}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title='Deliver to'>
          <div className='flex gap-3 p-5 text-sm leading-relaxed'>
            <FiMapPin aria-hidden='true' className='mt-1 size-4 shrink-0 text-ink-soft' />
            <address className='not-italic'>
              <p className='font-semibold'>{address?.fullName}</p>
              <p>{address?.addressLine1}</p>
              {address?.addressLine2 && <p>{address.addressLine2}</p>}
              <p>
                {address?.city}, {address?.state} {address?.postalCode}
              </p>
              <p className='mt-1 text-ink-soft'>{address?.phone}</p>
              {order.contactHidden && (
                <p className='mt-2 text-xs text-ink-soft'>Street and phone are shown only to the rider who takes this delivery.</p>
              )}
            </address>
          </div>
        </Panel>
      </div>
    </div>
  )
}

export default DeliveryScanResultPage
