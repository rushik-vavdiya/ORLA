import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiCreditCard } from 'react-icons/fi'
import { getMyPayments } from '@shared/api/payment.api.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import { formatDateTime } from '@shared/utils/format.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'

const LIMIT = 10

const STATUS = {
  paid: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Paid' },
  created: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  failed: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Failed' }
}

const Payments = () => {
  const [payments, setPayments] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    getMyPayments({ page, limit: LIMIT })
      .then(response => {
        if (!active) return
        setPayments(response.data.data.payments || [])
        setPagination(response.data.data.pagination || null)
      })
      .catch(requestError => {
        if (!active) return
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            'Could not load payment history'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page])

  return (
    <div className='grid gap-6'>
      <header className='flex flex-wrap items-end justify-between gap-4 pb-1'>
        <div>
          <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>
            Payment history
          </h2>
          <p className='mt-2 text-sm text-ink-soft'>
            Successful and attempted Razorpay payments for your orders.
          </p>
        </div>
        <p className='text-sm text-ink-soft'>
          <span className='font-display text-2xl font-semibold tabular-nums text-ink'>
            {pagination?.total ?? '–'}
          </span>{' '}
          transactions
        </p>
      </header>

      {error && (
        <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {loading && (
        <div className='grid gap-3' role='status' aria-label='Loading payments'>
          {[1, 2, 3].map(n => (
            <div key={n} className='h-20 animate-pulse rounded-2xl border border-line bg-white' />
          ))}
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <div className='border border-dashed border-ink/20 px-6 py-16 text-center'>
          <span className='mx-auto grid size-12 place-items-center rounded-full bg-ivory'>
            <FiCreditCard aria-hidden='true' className='size-5 text-clay' />
          </span>
          <p className='mt-4 text-sm text-ink-soft'>No payments yet.</p>
          <Link
            to='/collection'
            className='mt-5 inline-flex min-h-11 items-center rounded-full border border-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-ink hover:text-ivory'
          >
            Shop the edit
          </Link>
        </div>
      )}

      {!loading && payments.length > 0 && (
        <ul className='divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white'>
          {payments.map(payment => {
            const style = STATUS[payment.status] || STATUS.created

            return (
              <li
                key={payment.id}
                className='flex flex-wrap items-center justify-between gap-4 px-5 py-4'
              >
                <div className='min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <StatusPill {...style}>{style.label}</StatusPill>
                    <Link
                      to={`/profile/orders/${payment.orderId}`}
                      className='font-semibold hover:text-clay'
                    >
                      {payment.orderNumber}
                    </Link>
                  </div>
                  <p className='mt-1 text-sm text-ink-soft'>
                    {payment.paidAt
                      ? formatDateTime(payment.paidAt)
                      : formatDateTime(payment.createdAt)}
                    {payment.method ? ` · ${payment.method}` : ''}
                    {payment.razorpayPaymentId
                      ? ` · ${payment.razorpayPaymentId}`
                      : ''}
                  </p>
                </div>
                <p className='font-display text-xl font-semibold tabular-nums'>
                  {formatPrice(payment.amountPaise)}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {!loading && pagination && pagination.total > 0 && (
        <div className='overflow-hidden rounded-2xl border border-line bg-white'>
          <Pagination
            firstRow={(pagination.currentPage - 1) * pagination.limit + 1}
            lastRow={
              (pagination.currentPage - 1) * pagination.limit + payments.length
            }
            total={pagination.total}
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

export default Payments
