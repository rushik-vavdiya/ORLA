import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { FiAlertCircle, FiArrowLeft, FiCheckCircle } from 'react-icons/fi'
import { getSellerById } from '@shared/api/seller.api.js'
import {
  approveSellerThunk,
  getSellerDashboardStatsThunk,
  rejectSellerThunk,
  suspendSellerThunk
} from '@shared/redux/thunks/seller.thunk.js'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { formatDate, formatDateTime, getInitials } from '@shared/utils/format.js'
import RejectSellerDialog from '../components/RejectSellerDialog.jsx'
import { SELLER_STATUS_STYLES } from '../utils/sellerStatus.js'

const smallLabelClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const buttonClass =
  'inline-flex min-h-11 items-center justify-center border px-6 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-50'

// What the admin should look at before deciding
const GUIDELINES = [
  'The store name is not offensive and does not copy a known brand.',
  'The description says clearly what will be sold.',
  'The address looks real and complete.',
  'The owner account is active and uses a real name.'
]

const Card = ({ title, children }) => (
  <section className='border border-line bg-white'>
    <h3 className='border-b border-line px-5 py-4 font-display text-base font-semibold tracking-[-0.02em]'>
      {title}
    </h3>
    <div className='p-5'>{children}</div>
  </section>
)

const Field = ({ label, children, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className={smallLabelClass}>{label}</dt>
    <dd className='mt-1 break-words text-sm font-medium'>
      {children || <span className='font-normal text-ink-soft'>Not provided</span>}
    </dd>
  </div>
)

// Simple automatic checks, shown so missing details stand out
const getChecks = seller => {
  const address = seller.storeAddress || {}

  return [
    { label: 'Description has at least 50 characters', ok: (seller.description || '').trim().length >= 50 },
    { label: 'Street, city and country given', ok: Boolean(address.addressLine1 && address.city && address.country) },
    { label: 'State and postal code given', ok: Boolean(address.state && address.postalCode) },
    { label: 'Seller type chosen', ok: Boolean(seller.sellerType) },
    { label: 'Owner account is active', ok: seller.user?.status === 'active' }
  ]
}

const SellerReview = () => {
  const { sellerId } = useParams()
  const dispatch = useDispatch()
  const [confirm, confirmDialog] = useConfirm()
  const [data, setData] = useState(null) // { seller, productCount }
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [rejecting, setRejecting] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await getSellerById(sellerId)
      setData(response.data.data)
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load this application.')
    }
  }, [sellerId])

  useEffect(() => {
    load()
  }, [load])

  // Runs approve, reject or suspend, then reloads the application and the badge counts
  const runAction = async action => {
    setSaving(true)
    setError('')
    const result = await dispatch(action)

    if (result.error) {
      setError(result.payload || 'Request failed')
    } else {
      await load()
      dispatch(getSellerDashboardStatsThunk())
    }

    setSaving(false)
  }

  const handleReject = reason => {
    setRejecting(false)
    runAction(rejectSellerThunk({ sellerId, reason }))
  }

  const handleSuspend = async () => {
    const ok = await confirm({
      title: `Suspend ${data.seller.storeName}?`,
      message: 'They will not be able to sell until you restore access.',
      confirmLabel: 'Suspend'
    })
    if (ok) runAction(suspendSellerThunk(sellerId))
  }

  const backLink = (
    <Link to='/admin/sellers' className='inline-flex items-center gap-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink'>
      <FiArrowLeft aria-hidden='true' className='size-4' />
      All sellers
    </Link>
  )

  // While another application is loading, the old one must not be shown
  if (!data || data.seller._id !== sellerId) {
    return (
      <div className='grid gap-4'>
        {backLink}
        <p role={error ? 'alert' : 'status'} className={`border border-line bg-white p-6 text-sm ${error ? 'text-bad' : 'text-ink-soft'}`}>
          {error || 'Loading application…'}
        </p>
      </div>
    )
  }

  const { seller, productCount } = data
  const owner = seller.user
  const address = seller.storeAddress || {}
  const style = SELLER_STATUS_STYLES[seller.approvalStatus] || SELLER_STATUS_STYLES.suspended
  const checks = getChecks(seller)
  const passed = checks.filter(check => check.ok).length
  const isPending = seller.approvalStatus === 'pending'

  const timeline = [
    { label: 'Application submitted', date: seller.createdAt },
    seller.resubmittedAt && { label: 'Sent again after changes', date: seller.resubmittedAt },
    seller.reviewedAt && {
      label: seller.approvalStatus === 'rejected' ? 'Rejected' : 'Approved',
      date: seller.reviewedAt
    }
  ].filter(Boolean)

  return (
    <div className='grid gap-5'>
      {backLink}

      <header className='flex flex-wrap items-center justify-between gap-5 border border-line bg-white p-5 sm:p-6'>
        <div className='flex min-w-0 items-center gap-4'>
          {seller.logo?.url ? (
            <img loading='lazy' decoding='async' src={resizedImage(seller.logo.url, 160)} alt='' className='size-16 shrink-0 rounded-full object-cover' />
          ) : (
            <span aria-hidden='true' className='grid size-16 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-semibold text-ivory'>
              {getInitials(seller.storeName)}
            </span>
          )}
          <div className='min-w-0'>
            <h2 className='break-words font-display text-2xl font-semibold tracking-[-0.03em]'>{seller.storeName}</h2>
            <p className='mt-1 break-all text-sm text-ink-soft'>/sellers/{seller.storeSlug}</p>
            <StatusPill {...style} className='mt-2 capitalize'>{seller.approvalStatus}</StatusPill>
          </div>
        </div>

        <div className='flex w-full flex-wrap gap-3 sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-none'>
          {isPending && (
            <>
              <button type='button' onClick={() => setRejecting(true)} disabled={saving} className={`${buttonClass} border-bad/30 text-bad hover:border-bad hover:bg-bad hover:text-white`}>
                Reject
              </button>
              <button type='button' onClick={() => runAction(approveSellerThunk(sellerId))} disabled={saving} className={`${buttonClass} border-ok bg-ok text-white hover:opacity-90`}>
                Approve
              </button>
            </>
          )}
          {seller.approvalStatus === 'approved' && (
            <button type='button' onClick={handleSuspend} disabled={saving} className={`${buttonClass} border-bad/30 text-bad hover:border-bad hover:bg-bad hover:text-white`}>
              Suspend
            </button>
          )}
        </div>
      </header>

      {error && (
        <p role='alert' className='border border-bad/30 bg-bad/5 px-5 py-3 text-sm text-bad'>{error}</p>
      )}

      {seller.approvalStatus === 'rejected' && (
        <div className='border border-bad/30 bg-bad/5 p-5'>
          <p className={smallLabelClass}>Reason for rejection</p>
          <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
            {seller.rejectionReason || 'No reason was recorded.'}
          </p>
        </div>
      )}

      {isPending && seller.resubmittedAt && (
        <div className='border border-warn/30 bg-warn/10 p-5'>
          <p className={smallLabelClass}>Sent again. It was rejected before for this reason</p>
          <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
            {seller.rejectionReason || 'No reason was recorded.'}
          </p>
        </div>
      )}

      <div className='grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]'>
        <div className='grid gap-5'>
          <Card title='Store details'>
            <dl className='grid gap-5 sm:grid-cols-2'>
              <Field label='Store name'>{seller.storeName}</Field>
              <Field label='Store link'>/sellers/{seller.storeSlug}</Field>
              <Field label='Seller type'>
                {seller.sellerType && <span className='capitalize'>{seller.sellerType}</span>}
              </Field>
              <Field label='Products listed'>{String(productCount)}</Field>
              <Field label='About the store' className='sm:col-span-2'>
                {seller.description && <span className='whitespace-pre-line font-normal leading-relaxed'>{seller.description}</span>}
              </Field>
            </dl>
          </Card>

          <Card title='Business address'>
            <dl className='grid gap-5 sm:grid-cols-2'>
              <Field label='Address line 1' className='sm:col-span-2'>{address.addressLine1}</Field>
              <Field label='Address line 2' className='sm:col-span-2'>{address.addressLine2}</Field>
              <Field label='City'>{address.city}</Field>
              <Field label='State'>{address.state}</Field>
              <Field label='Postal code'>{address.postalCode}</Field>
              <Field label='Country'>{address.country}</Field>
            </dl>
          </Card>

          <Card title='Applicant'>
            <dl className='grid gap-5 sm:grid-cols-2'>
              <Field label='Name'>{owner?.name}</Field>
              <Field label='Email'>
                {owner?.email && <a href={`mailto:${owner.email}`} className='underline underline-offset-4 hover:text-clay'>{owner.email}</a>}
              </Field>
              <Field label='Account status'>
                {owner?.status && <span className='capitalize'>{owner.status}</span>}
              </Field>
              <Field label='Account type'>
                {owner?.role && <span className='capitalize'>{owner.role}</span>}
              </Field>
              <Field label='Member since'>{owner?.createdAt && formatDate(owner.createdAt)}</Field>
            </dl>
          </Card>
        </div>

        <aside className='grid gap-5'>
          <Card title={`Automatic checks (${passed}/${checks.length})`}>
            <ul className='grid gap-3 text-sm'>
              {checks.map(check => (
                <li key={check.label} className='flex items-start gap-3'>
                  {check.ok ? (
                    <FiCheckCircle aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-ok' />
                  ) : (
                    <FiAlertCircle aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-warn' />
                  )}
                  <span>
                    <span className='sr-only'>{check.ok ? 'Passed: ' : 'Needs attention: '}</span>
                    {check.label}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title='Review guidelines'>
            <ul className='grid list-disc gap-2 pl-4 text-sm leading-relaxed text-ink-soft'>
              {GUIDELINES.map(line => <li key={line}>{line}</li>)}
            </ul>
            <p className='mt-4 border-t border-line pt-4 text-sm leading-relaxed text-ink-soft'>
              Approving turns this customer account into a seller account. If you reject, write what needs to change.
            </p>
          </Card>

          <Card title='Timeline'>
            <ol className='grid gap-4'>
              {timeline.map(item => (
                <li key={item.label} className='border-l-2 border-clay pl-4'>
                  <p className='text-sm font-semibold'>{item.label}</p>
                  <p className='text-xs text-ink-soft'>{formatDateTime(item.date)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>

      {rejecting && (
        <RejectSellerDialog storeName={seller.storeName} onSubmit={handleReject} onClose={() => setRejecting(false)} />
      )}
      {confirmDialog}
    </div>
  )
}

export default SellerReview
