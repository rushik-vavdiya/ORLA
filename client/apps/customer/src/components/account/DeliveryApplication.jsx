import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiCheckCircle,
  FiClock,
  FiSlash,
  FiXCircle
} from 'react-icons/fi'
import {
  ApplyWizard,
  FieldLabel,
  StepHeading,
  applyFieldClass
} from './ApplyWizard.jsx'
import {
  applyForDeliveryThunk,
  getMyDeliveryProfileThunk
} from '@shared/redux/thunks/delivery.thunk.js'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { formatDate } from '@shared/utils/format.js'

const STEPS = [
  { label: 'Contact', title: 'Your contact', text: 'Filled from your login — edit if needed.' },
  { label: 'Vehicle', title: 'Your vehicle', text: 'What you use for pickups and drop-offs.' },
  { label: 'Address', title: 'Your address', text: 'Where you are based for assignment matching.' },
  { label: 'Review', title: 'Review & submit', text: 'Check everything, then send your application.' }
]

const VEHICLE_TYPES = [
  { value: 'bike', label: 'Bike' },
  { value: 'scooter', label: 'Scooter' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' }
]

const emptyForm = {
  fullName: '',
  phone: '',
  email: '',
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

const pickSavedPhone = addresses => {
  if (!Array.isArray(addresses) || addresses.length === 0) return ''
  const preferred = addresses.find(item => item.isDefault) || addresses[0]
  return preferred?.phone || ''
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

const smallLabelClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const DeliveryApplication = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)

  const [profile, setProfile] = useState(null)
  const [checked, setChecked] = useState(false)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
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

  // Prefill name + email from login; phone from a saved address when available
  useEffect(() => {
    if (!user) return

    setForm(current => ({
      ...current,
      fullName: current.fullName || user.name || '',
      email: current.email || user.email || ''
    }))

    let active = true
    dispatch(getAddressesThunk()).then(result => {
      if (!active || result.error) return
      const phone = pickSavedPhone(result.payload)
      if (!phone) return
      setForm(current => ({
        ...current,
        phone: current.phone || phone
      }))
    })

    return () => {
      active = false
    }
  }, [dispatch, user])

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const goToStep = number => {
    setError('')
    setConfirmed(false)
    setStep(number)
  }

  const startReapply = () => {
    if (!profile) return

    setForm({
      fullName: profile.fullName || user?.name || '',
      phone: profile.phone || '',
      email: profile.email || user?.email || '',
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
    goToStep(0)
    setReapplying(true)
  }

  const submitApplication = async () => {
    setSaving(true)
    setError('')

    const result = await dispatch(
      applyForDeliveryThunk({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: (user?.email || form.email).trim(),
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

  const handleSubmit = event => {
    event.preventDefault()

    if (step < STEPS.length - 1) {
      goToStep(step + 1)
      return
    }

    submitApplication()
  }

  if (!checked) {
    return (
      <div className='h-64 animate-pulse rounded-xl border border-line bg-white' aria-hidden='true' />
    )
  }

  if (user?.role && user.role !== 'customer' && !profile) {
    return (
      <div className='rounded-xl border border-line bg-white p-6 text-sm text-ink-soft'>
        Your account type cannot apply to become a delivery partner.
      </div>
    )
  }

  if (profile && !reapplying) {
    const info = STATUS_INFO[profile.approvalStatus] || STATUS_INFO.pending
    const Icon = info.icon

    return (
      <section className='rounded-xl border border-line bg-white p-6 sm:p-8'>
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
            <dt className='text-xs uppercase tracking-[0.12em] text-ink-soft'>Email</dt>
            <dd className='mt-1 font-medium'>{profile.email || '—'}</dd>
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

  const addressText = [
    form.addressLine1,
    form.addressLine2,
    form.city,
    form.state,
    form.postalCode,
    form.country
  ]
    .filter(Boolean)
    .join(', ')

  const current = STEPS[step]

  return (
    <>
      {reapplying && (
        <div className='mb-4 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-bad/30 bg-bad/5 p-4 sm:p-5'>
          <div className='min-w-0'>
            <h2 className={smallLabelClass}>Please fix this before sending again</h2>
            <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
              {profile?.rejectionReason || 'Update your details and submit again.'}
            </p>
          </div>
          <button
            type='button'
            onClick={() => setReapplying(false)}
            className='text-xs font-semibold underline underline-offset-4 hover:text-clay'
          >
            Cancel
          </button>
        </div>
      )}

      <ApplyWizard
        steps={STEPS}
        currentStep={step}
        onBack={() => goToStep(step - 1)}
        onSubmit={handleSubmit}
        saving={saving}
        error={error}
      >
        <StepHeading stepNumber={step + 1} title={current.title} text={current.text} />

        {step === 0 && (
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            <div>
              <FieldLabel htmlFor='delivery-fullName' required>
                Full name
              </FieldLabel>
              <input
                id='delivery-fullName'
                name='fullName'
                value={form.fullName}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={80}
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='delivery-phone' required>
                Mobile number
              </FieldLabel>
              <input
                id='delivery-phone'
                name='phone'
                type='tel'
                value={form.phone}
                onChange={handleChange}
                required
                minLength={8}
                maxLength={20}
                pattern='[0-9+\-\s()]{8,20}'
                title='Enter a valid phone number'
                className={applyFieldClass}
              />
            </div>
            <div className='sm:col-span-2 lg:col-span-1'>
              <FieldLabel htmlFor='delivery-email' required>
                Email
              </FieldLabel>
              <input
                id='delivery-email'
                name='email'
                type='email'
                value={form.email}
                readOnly
                required
                maxLength={254}
                className={`${applyFieldClass} cursor-default bg-stone/40 text-ink-soft`}
                title='Email comes from your login and cannot be changed here'
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            <div>
              <FieldLabel htmlFor='delivery-vehicleType' required>
                Vehicle type
              </FieldLabel>
              <select
                id='delivery-vehicleType'
                name='vehicleType'
                value={form.vehicleType}
                onChange={handleChange}
                required
                className={applyFieldClass}
              >
                {VEHICLE_TYPES.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor='delivery-vehicleNumber' required>
                Vehicle number
              </FieldLabel>
              <input
                id='delivery-vehicleNumber'
                name='vehicleNumber'
                value={form.vehicleNumber}
                onChange={handleChange}
                required
                maxLength={32}
                className={applyFieldClass}
              />
            </div>
            <div className='sm:col-span-2 lg:col-span-1'>
              <FieldLabel htmlFor='delivery-city' required>
                City
              </FieldLabel>
              <input
                id='delivery-city'
                name='city'
                value={form.city}
                onChange={handleChange}
                required
                maxLength={100}
                className={applyFieldClass}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='sm:col-span-2'>
              <FieldLabel htmlFor='delivery-addressLine1' required>
                Street address
              </FieldLabel>
              <input
                id='delivery-addressLine1'
                name='addressLine1'
                value={form.addressLine1}
                onChange={handleChange}
                required
                maxLength={200}
                className={applyFieldClass}
              />
            </div>
            <div className='sm:col-span-2'>
              <FieldLabel htmlFor='delivery-addressLine2'>Address line 2</FieldLabel>
              <input
                id='delivery-addressLine2'
                name='addressLine2'
                value={form.addressLine2}
                onChange={handleChange}
                maxLength={200}
                placeholder='optional'
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='delivery-country' required>
                Country
              </FieldLabel>
              <input
                id='delivery-country'
                name='country'
                value={form.country}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={100}
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='delivery-state' required>
                State / region
              </FieldLabel>
              <input
                id='delivery-state'
                name='state'
                value={form.state}
                onChange={handleChange}
                required
                maxLength={100}
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='delivery-postalCode' required>
                Postal code
              </FieldLabel>
              <input
                id='delivery-postalCode'
                name='postalCode'
                value={form.postalCode}
                onChange={handleChange}
                required
                maxLength={20}
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='delivery-city-address' required>
                City
              </FieldLabel>
              <input
                id='delivery-city-address'
                name='city'
                value={form.city}
                onChange={handleChange}
                required
                maxLength={100}
                className={applyFieldClass}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <>
            <dl className='grid gap-3 text-sm sm:grid-cols-2'>
              {[
                {
                  title: 'Contact',
                  target: 0,
                  lines: (
                    <>
                      <b className='block text-base font-semibold'>{form.fullName}</b>
                      <span className='mt-1 block text-ink-soft'>{form.phone}</span>
                      <span className='mt-1 block break-all text-ink-soft'>{form.email}</span>
                    </>
                  )
                },
                {
                  title: 'Vehicle',
                  target: 1,
                  lines: (
                    <span className='block capitalize leading-relaxed'>
                      {form.vehicleType}
                      {form.vehicleNumber ? ` · ${form.vehicleNumber}` : ''}
                      {form.city ? ` · ${form.city}` : ''}
                    </span>
                  )
                },
                {
                  title: 'Address',
                  target: 2,
                  lines: <span className='block leading-relaxed'>{addressText}</span>
                }
              ].map(card => (
                <div
                  key={card.title}
                  className={`border border-line bg-ivory/60 p-5 ${card.title === 'Address' ? 'sm:col-span-2' : ''}`}
                >
                  <dt className='mb-3 flex items-center justify-between gap-3 border-b border-line pb-3'>
                    <span className={smallLabelClass}>{card.title}</span>
                    <button
                      type='button'
                      onClick={() => goToStep(card.target)}
                      className='text-xs font-semibold underline underline-offset-4 hover:text-clay'
                    >
                      Edit
                    </button>
                  </dt>
                  <dd className='min-w-0'>{card.lines}</dd>
                </div>
              ))}
            </dl>

            <div>
              <FieldLabel htmlFor='delivery-notes'>Notes</FieldLabel>
              <textarea
                id='delivery-notes'
                name='notes'
                rows={3}
                value={form.notes}
                onChange={handleChange}
                maxLength={1000}
                placeholder='optional'
                className={`${applyFieldClass} min-h-[96px] resize-y`}
              />
            </div>

            <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4 text-sm leading-relaxed has-[:checked]:border-clay has-[:checked]:bg-clay/5'>
              <input
                type='checkbox'
                checked={confirmed}
                onChange={event => setConfirmed(event.target.checked)}
                required
                className='mt-0.5 size-5 shrink-0 accent-clay'
              />
              <span>
                I confirm these details are correct and I have read the{' '}
                <Link to='/terms' target='_blank' className='font-semibold underline underline-offset-4 hover:text-clay'>
                  Terms of service
                </Link>
                .
              </span>
            </label>
          </>
        )}
      </ApplyWizard>
    </>
  )
}

export default DeliveryApplication
