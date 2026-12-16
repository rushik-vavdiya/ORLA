import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiCheckCircle,
  FiClock,
  FiSlash,
  FiTruck,
  FiXCircle
} from 'react-icons/fi'
import {
  applyForDeliveryThunk,
  getMyDeliveryProfileThunk
} from '@shared/redux/thunks/delivery.thunk.js'
import { formatDate } from '@shared/utils/format.js'

const VEHICLE_TYPES = [
  { value: 'bike', label: 'Bike' },
  { value: 'scooter', label: 'Scooter' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' }
]

const emptyForm = {
  fullName: '',
  phone: '',
  vehicleType: 'bike',
  vehicleNumber: '',
  city: '',
  addressLine1: '',
  addressLine2: '',
  state: '',
  postalCode: '',
  country: 'India',
  notes: ''
}

const STATUS_INFO = {
  pending: {
    icon: FiClock,
    color: 'bg-warn/10 text-warn',
    title: 'Application under review',
    text: 'Thanks for applying. Our team will review your delivery partner application soon.'
  },
  approved: {
    icon: FiCheckCircle,
    color: 'bg-ok/10 text-ok',
    title: 'You are approved',
    text: 'You are now a delivery partner. Log out and sign back in, then open the delivery panel.'
  },
  rejected: {
    icon: FiXCircle,
    color: 'bg-bad/10 text-bad',
    title: 'Application not approved',
    text: 'Sorry, your application was not approved this time.'
  },
  suspended: {
    icon: FiSlash,
    color: 'bg-stone text-ink-soft',
    title: 'Access suspended',
    text: 'Your delivery access is paused. Please contact support for help.'
  }
}

const fieldClass =
  'min-h-12 w-full border border-line bg-ivory px-[13px] py-3 text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const labelClass = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

const DeliveryApplication = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)

  const [profile, setProfile] = useState(null)
  const [checked, setChecked] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reapplying, setReapplying] = useState(false)

  useEffect(() => {
    let active = true

    dispatch(getMyDeliveryProfileThunk()).then(result => {
      if (!active) return
      setProfile(result.payload?.delivery || null)
      setChecked(true)
    })

    return () => {
      active = false
    }
  }, [dispatch])

  useEffect(() => {
    if (!user?.name) return
    setForm(current =>
      current.fullName ? current : { ...current, fullName: user.name }
    )
  }, [user?.name])

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const startReapply = () => {
    if (!profile) return

    setForm({
      fullName: profile.fullName || '',
      phone: profile.phone || '',
      vehicleType: profile.vehicleType || 'bike',
      vehicleNumber: profile.vehicleNumber || '',
      city: profile.city || profile.address?.city || '',
      addressLine1: profile.address?.addressLine1 || '',
      addressLine2: profile.address?.addressLine2 || '',
      state: profile.address?.state || '',
      postalCode: profile.address?.postalCode || '',
      country: profile.address?.country || 'India',
      notes: profile.notes || ''
    })
    setReapplying(true)
    setError('')
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setSaving(true)

    const result = await dispatch(
      applyForDeliveryThunk({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        vehicleType: form.vehicleType,
        vehicleNumber: form.vehicleNumber.trim(),
        city: form.city.trim(),
        notes: form.notes.trim(),
        address: {
          addressLine1: form.addressLine1.trim(),
          addressLine2: form.addressLine2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country.trim() || 'India'
        }
      })
    )

    setSaving(false)

    if (result.error) {
      setError(result.payload || 'Could not submit your application')
      return
    }

    setProfile(result.payload.delivery)
    setReapplying(false)
  }

  if (!checked) {
    return <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
  }

  if (user?.role && user.role !== 'customer' && !profile) {
    return (
      <div className='border border-line bg-white p-6 text-sm text-ink-soft'>
        Your account type cannot apply to become a delivery partner.
      </div>
    )
  }

  if (profile && !reapplying) {
    const info = STATUS_INFO[profile.approvalStatus] || STATUS_INFO.pending
    const Icon = info.icon

    return (
      <section className='border border-line bg-white p-6 sm:p-8'>
        <span className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold ${info.color}`}>
          <Icon aria-hidden='true' className='size-4' />
          {profile.approvalStatus}
        </span>
        <h2 className='mt-4 font-display text-2xl font-semibold tracking-[-0.02em]'>{info.title}</h2>
        <p className='mt-2 max-w-[60ch] text-sm leading-relaxed text-ink-soft'>{info.text}</p>

        {profile.rejectionReason && (
          <p className='mt-4 border border-bad/20 bg-bad/5 px-4 py-3 text-sm text-bad'>
            Reason: {profile.rejectionReason}
          </p>
        )}

        <dl className='mt-6 grid gap-3 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>Name</dt>
            <dd className='mt-1 font-medium'>{profile.fullName}</dd>
          </div>
          <div>
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>Phone</dt>
            <dd className='mt-1 font-medium'>{profile.phone}</dd>
          </div>
          <div>
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>City</dt>
            <dd className='mt-1 font-medium'>{profile.city}</dd>
          </div>
          <div>
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>Vehicle</dt>
            <dd className='mt-1 font-medium capitalize'>
              {profile.vehicleType}
              {profile.vehicleNumber ? ` · ${profile.vehicleNumber}` : ''}
            </dd>
          </div>
          <div>
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>Submitted</dt>
            <dd className='mt-1 font-medium'>{formatDate(profile.createdAt)}</dd>
          </div>
        </dl>

        <div className='mt-6 flex flex-wrap gap-3'>
          {profile.approvalStatus === 'approved' && (
            <Link
              to='/delivery'
              className='inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
            >
              Open delivery panel
            </Link>
          )}
          {profile.approvalStatus === 'rejected' && (
            <button
              type='button'
              onClick={startReapply}
              className='inline-flex min-h-11 items-center border border-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory'
            >
              Edit and apply again
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <form onSubmit={handleSubmit} className='border border-line bg-white p-6 sm:p-8'>
      <div className='flex items-start gap-4'>
        <span className='grid size-11 shrink-0 place-items-center bg-clay/10 text-clay'>
          <FiTruck aria-hidden='true' className='size-5' />
        </span>
        <div>
          <h2 className='font-display text-xl font-semibold tracking-[-0.02em]'>
            {reapplying ? 'Update your application' : 'Delivery partner details'}
          </h2>
          <p className='mt-1 text-sm text-ink-soft'>
            Tell us how we can reach you and what you drive. Admin approval is required.
          </p>
        </div>
      </div>

      {reapplying && (
        <button
          type='button'
          onClick={() => setReapplying(false)}
          className='mt-4 text-xs font-semibold underline underline-offset-4 hover:text-clay'
        >
          Cancel re-apply
        </button>
      )}

      <div className='mt-8 grid gap-4 sm:grid-cols-2'>
        <div>
          <label htmlFor='delivery-fullName' className={labelClass}>Full name</label>
          <input id='delivery-fullName' name='fullName' value={form.fullName} onChange={handleChange} required className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-phone' className={labelClass}>Phone</label>
          <input id='delivery-phone' name='phone' value={form.phone} onChange={handleChange} required className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-vehicleType' className={labelClass}>Vehicle type</label>
          <select id='delivery-vehicleType' name='vehicleType' value={form.vehicleType} onChange={handleChange} className={fieldClass}>
            {VEHICLE_TYPES.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor='delivery-vehicleNumber' className={labelClass}>Vehicle number (optional)</label>
          <input id='delivery-vehicleNumber' name='vehicleNumber' value={form.vehicleNumber} onChange={handleChange} className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-city' className={labelClass}>City</label>
          <input id='delivery-city' name='city' value={form.city} onChange={handleChange} required className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-postalCode' className={labelClass}>Postal code</label>
          <input id='delivery-postalCode' name='postalCode' value={form.postalCode} onChange={handleChange} className={fieldClass} />
        </div>
        <div className='sm:col-span-2'>
          <label htmlFor='delivery-addressLine1' className={labelClass}>Address</label>
          <input id='delivery-addressLine1' name='addressLine1' value={form.addressLine1} onChange={handleChange} required className={fieldClass} />
        </div>
        <div className='sm:col-span-2'>
          <label htmlFor='delivery-addressLine2' className={labelClass}>Address line 2 (optional)</label>
          <input id='delivery-addressLine2' name='addressLine2' value={form.addressLine2} onChange={handleChange} className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-state' className={labelClass}>State</label>
          <input id='delivery-state' name='state' value={form.state} onChange={handleChange} className={fieldClass} />
        </div>
        <div>
          <label htmlFor='delivery-country' className={labelClass}>Country</label>
          <input id='delivery-country' name='country' value={form.country} onChange={handleChange} required className={fieldClass} />
        </div>
        <div className='sm:col-span-2'>
          <label htmlFor='delivery-notes' className={labelClass}>Notes (optional)</label>
          <textarea
            id='delivery-notes'
            name='notes'
            rows={3}
            value={form.notes}
            onChange={handleChange}
            className={`${fieldClass} min-h-[96px] resize-y`}
          />
        </div>
      </div>

      {error && (
        <p role='alert' className='mt-5 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <button
        type='submit'
        disabled={saving}
        className='mt-6 min-h-12 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:opacity-60'
      >
        {saving ? 'Submitting…' : 'Submit application'}
      </button>
    </form>
  )
}

export default DeliveryApplication
