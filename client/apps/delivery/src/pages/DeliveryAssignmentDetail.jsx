import { useEffect, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import { Link, useParams } from 'react-router-dom'
import {
  FiArrowLeft,
  FiCheck,
  FiMapPin,
  FiPhone
} from 'react-icons/fi'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { getAssignmentById, acceptAssignment } from '@shared/api/delivery.api.js'
import {
  completeDeliveryOrder,
  startDeliveryOrder
} from '@shared/api/orders.api.js'
import { formatDateTime } from '@shared/utils/format.js'
import { estimatedDeliveryLabel } from '@shared/utils/delivery.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'
import Panel from '../components/dashboard/Panel.jsx'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import { NEXT_ACTION, STATUS_STYLES } from '../utils/deliveryStatus.js'

const STEPS = [
  ['open', 'Open'],
  ['assigned', 'Accepted'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered']
]

const Tracker = ({ status }) => {
  const normalized = status === 'accepted' ? 'assigned' : status
  const current = STEPS.findIndex(([key]) => key === normalized)

  return (
    <ol className='grid gap-0 p-5 sm:grid-cols-4'>
      {STEPS.map(([key, label], index) => {
        const done = index < current || normalized === 'delivered'
        const active = index === current && normalized !== 'delivered'

        return (
          <li key={key} className='relative flex gap-3 pb-6 last:pb-0 sm:flex-col sm:gap-2 sm:pb-0'>
            {index < STEPS.length - 1 && (
              <span
                aria-hidden='true'
                className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px sm:left-7 sm:top-[13px] sm:h-px sm:w-[calc(100%-1.75rem)] ${
                  done && index < current ? 'bg-ok' : 'bg-line'
                }`}
              />
            )}
            <span
              className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-xs ${
                done
                  ? 'border-ok bg-ok text-white'
                  : active
                    ? 'border-clay bg-clay text-white'
                    : 'border-line bg-white text-ink-soft'
              }`}
            >
              {done ? <FiCheck aria-hidden='true' className='size-3.5' /> : index + 1}
            </span>
            <span className={`pt-1 text-[13px] sm:pt-0 ${active ? 'font-semibold' : 'text-ink-soft'}`}>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const DeliveryAssignmentDetail = () => {
  const { assignmentId } = useParams()
  const [item, setItem] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setError('')

    try {
      const response = await getAssignmentById(assignmentId)
      setItem(response.data.data.assignment)
    } catch (requestError) {
      setItem(null)
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Assignment not found'
      )
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignmentId])

  // Someone took the job or the order changed: load it again
  useLive(load)

  const onAccept = async () => {
    setSaving(true)
    setError('')

    try {
      await acceptAssignment(assignmentId)
      await load() // also brings the order's status
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not accept this job'
      )
    } finally {
      setSaving(false)
    }
  }

  const onAdvance = async nextStatus => {
    if (!item?.orderId) return
    setSaving(true)
    setError('')

    try {
      if (nextStatus === 'out_for_delivery') {
        await startDeliveryOrder(item.orderId)
      } else if (nextStatus === 'delivered') {
        await completeDeliveryOrder(item.orderId)
      }
      await load()
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not update status'
      )
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) {
    return <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
  }

  if (!item) {
    return (
      <div className='mx-auto grid max-w-3xl gap-4'>
        <Link
          to={`${DELIVERY_BASE_PATH}/assignments`}
          className='inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] hover:text-clay'
        >
          <FiArrowLeft aria-hidden='true' className='size-4' /> Assignments
        </Link>
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error || 'Assignment not found'}
        </p>
      </div>
    )
  }

  const style = STATUS_STYLES[item.status] || STATUS_STYLES.assigned
  const action = NEXT_ACTION[item.status]
  const isOpen = item.status === 'open'
  // Out for delivery is offered only after the label was scanned as shipped
  const needsScan = item.status === 'assigned' && item.orderStatus !== 'shipped'

  return (
    <div className='mx-auto grid max-w-5xl gap-6'>
      <Link
        to={`${DELIVERY_BASE_PATH}/assignments`}
        className='inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] hover:text-clay'
      >
        <FiArrowLeft aria-hidden='true' className='size-4' /> Assignments
      </Link>

      <header className='flex flex-wrap items-start justify-between gap-5 border border-line bg-white p-5 sm:p-6'>
        <div className='min-w-0'>
          <StatusPill {...style}>{style.label}</StatusPill>
          <h1 className='mt-3 break-all font-display text-2xl font-semibold tracking-[-0.02em]'>
            {item.orderNumber}
          </h1>
          <p className='mt-2 text-sm text-ink-soft'>
            {isOpen
              ? `Opened ${formatDateTime(item.offeredAt || item.assignedAt)}`
              : `Accepted ${formatDateTime(item.assignedAt)}`}
          </p>
          {item.status !== 'cancelled' && (
            <p className='mt-1 text-sm font-medium'>{estimatedDeliveryLabel(item)}</p>
          )}
        </div>

        <div className='flex flex-wrap gap-2'>
          {isOpen && (
            <button
              type='button'
              disabled={saving}
              onClick={onAccept}
              className='min-h-11 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
            >
              {saving ? 'Accepting…' : 'Accept first'}
            </button>
          )}
          {needsScan && (
            <Link
              to={`${DELIVERY_BASE_PATH}/scan`}
              className='inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
            >
              Scan label
            </Link>
          )}
          {action && !isOpen && !needsScan && (
            <button
              type='button'
              disabled={saving}
              onClick={() => onAdvance(action.next)}
              className='min-h-11 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
            >
              {saving ? 'Updating…' : action.label}
            </button>
          )}
          {item.orderId && !needsScan && (
            <Link
              to={`${DELIVERY_BASE_PATH}/scan/${item.orderId}`}
              className='inline-flex min-h-11 items-center border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
            >
              Order details
            </Link>
          )}
        </div>
      </header>

      {error && (
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <Panel title='Delivery tracking'>
        <Tracker status={item.status} />
      </Panel>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'>
        <Panel title={`Packages (${item.items?.length || 0})`}>
          <ul className='divide-y divide-line'>
            {(item.items || []).map((line, index) => (
              <li key={`${line.name}-${index}`} className='flex justify-between gap-4 px-5 py-4 text-sm'>
                <div>
                  <p className='font-medium'>{line.name}</p>
                  <p className='mt-0.5 text-[13px] text-ink-soft'>
                    {line.variant} · Qty {line.quantity}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <dl className='grid gap-2 border-t border-line bg-ivory/50 p-5 text-sm'>
            <div className='flex justify-between gap-4'>
              <dt className='text-ink-soft'>Packages</dt>
              <dd className='tabular-nums'>{item.packageCount}</dd>
            </div>
            <div className='flex justify-between gap-4'>
              <dt className='text-ink-soft'>Cash on delivery</dt>
              <dd className='tabular-nums'>
                {item.codPaise ? formatPrice(item.codPaise) : 'No COD'}
              </dd>
            </div>
          </dl>
        </Panel>

        <div className='grid gap-6'>
          <Panel title='Pickup (seller store)'>
            <div className='flex gap-3 p-5 text-sm leading-relaxed'>
              <FiMapPin aria-hidden='true' className='mt-1 size-4 shrink-0 text-ink-soft' />
              <div>
                <p className='font-semibold'>{item.seller?.storeName || 'Seller'}</p>
                <p>
                  {[item.seller?.city, item.seller?.state, item.seller?.country]
                    .filter(Boolean)
                    .join(', ') || 'Store location not set'}
                </p>
                <p className='mt-1 text-[13px] text-ink-soft'>
                  Matched to your area by seller city / state / country
                </p>
              </div>
            </div>
          </Panel>

          <Panel title='Deliver to'>
            <div className='space-y-4 p-5 text-sm leading-relaxed'>
              <div className='flex gap-3'>
                <FiMapPin aria-hidden='true' className='mt-1 size-4 shrink-0 text-ink-soft' />
                <address className='not-italic'>
                  <p className='font-semibold'>{item.customer.name}</p>
                  <p>{item.customer.addressLine1}</p>
                  {item.customer.addressLine2 && <p>{item.customer.addressLine2}</p>}
                  <p>
                    {item.customer.city}, {item.customer.state} {item.customer.postalCode}
                  </p>
                  {item.customer.country && <p>{item.customer.country}</p>}
                </address>
              </div>
              <a
                href={`tel:${String(item.customer.phone || '').replace(/\s/g, '')}`}
                className='inline-flex min-h-11 items-center gap-2 border border-line px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
              >
                <FiPhone aria-hidden='true' className='size-3.5' />
                {item.customer.phone}
              </a>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

export default DeliveryAssignmentDetail
