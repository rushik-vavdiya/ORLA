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
  ApplyMetaGrid,
  ApplyStatusCard,
  ApplyWizard,
  ChoiceGroup,
  FieldLabel,
  ReviewCard,
  StepHeading,
  applyFieldClass,
  applyHintClass,
  applyTextareaClass
} from './ApplyWizard.jsx'
import PhoneField from '@shared/components/forms/PhoneField.jsx'
import LocationFields from '@shared/components/forms/LocationFields.jsx'
import {
  applyForDeliveryThunk,
  getMyDeliveryProfileThunk
} from '@shared/redux/thunks/delivery.thunk.js'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { formatDate } from '@shared/utils/format.js'

const STEPS = [
  {
    label: 'Contact',
    short: 'Who you are',
    title: 'Your contact',
    text: 'We prefilled this from your login — edit anything that needs updating.'
  },
  {
    label: 'Vehicle',
    short: 'How you deliver',
    title: 'Your vehicle',
    text: 'What you use for pickups and drop-offs around your service area.'
  },
  {
    label: 'Address',
    short: 'Base area',
    title: 'Your address',
    text: 'Where you are based — used to match nearby delivery assignments.'
  },
  {
    label: 'Review',
    short: 'Submit',
    title: 'Review & submit',
    text: 'Check everything once, then send your application to our team.'
  }
]

const VEHICLE_TYPES = [
  { value: 'bike', label: 'Bike', hint: 'Two-wheeler, agile routes' },
  { value: 'scooter', label: 'Scooter', hint: 'City-friendly runs' },
  { value: 'car', label: 'Car', hint: 'Larger parcel loads' },
  { value: 'van', label: 'Van', hint: 'Bulk / multi-stop' }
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
      <div className='animate-pulse border border-line bg-white p-8' aria-hidden='true'>
        <div className='h-3 w-28 bg-stone/70' />
        <div className='mt-5 h-8 w-2/3 bg-stone/60' />
        <div className='mt-4 h-3 w-1/2 bg-stone/50' />
        <div className='mt-10 grid gap-3 sm:grid-cols-2'>
          <div className='h-20 bg-stone/40' />
          <div className='h-20 bg-stone/40' />
        </div>
      </div>
    )
  }

  if (user?.role && user.role !== 'customer' && !profile) {
    return (
      <ApplyStatusCard
        icon={FiSlash}
        toneClass='bg-stone text-ink-soft'
        title='Not available'
        text='Your account type cannot apply to become a delivery partner.'
      />
    )
  }

  if (profile && !reapplying) {
    const info = STATUS_INFO[profile.approvalStatus] || STATUS_INFO.pending
    const Icon = info.icon

    return (
      <ApplyStatusCard
        icon={Icon}
        toneClass={info.color}
        title={info.title}
        text={info.text}
        actions={
          <>
            {profile.approvalStatus === 'approved' && (
              <Link
                to='/delivery'
                className='inline-flex min-h-12 items-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
              >
                Open delivery panel
              </Link>
            )}
            {profile.approvalStatus === 'rejected' && (
              <button
                type='button'
                onClick={startReapply}
                className='inline-flex min-h-12 items-center border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
              >
                Edit and apply again
              </button>
            )}
          </>
        }
      >
        {profile.rejectionReason && (
          <div className='mb-6 border border-bad/30 bg-bad/5 px-4 py-4 text-sm text-bad'>
            <p className={smallLabelClass}>Reason</p>
            <p className='mt-2 whitespace-pre-line'>{profile.rejectionReason}</p>
          </div>
        )}

        <ApplyMetaGrid
          items={[
            { label: 'Name', value: profile.fullName },
            { label: 'Phone', value: profile.phone },
            { label: 'Email', value: profile.email },
            { label: 'City', value: profile.city },
            {
              label: 'Vehicle',
              value: `${profile.vehicleType}${
                profile.vehicleNumber ? ` · ${profile.vehicleNumber}` : ''
              }`
            },
            { label: 'Submitted', value: formatDate(profile.createdAt) }
          ]}
        />
      </ApplyStatusCard>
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
        <div className='mb-5 flex flex-wrap items-start justify-between gap-4 border border-bad/30 bg-bad/5 px-4 py-4 sm:px-5'>
          <div className='min-w-0'>
            <h2 className={smallLabelClass}>Fix these before sending again</h2>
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
          <div className='grid gap-5 md:grid-cols-2'>
            <div className='min-w-0'>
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
                autoComplete='name'
                className={applyFieldClass}
              />
            </div>

            <div className='min-w-0'>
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
                autoComplete='email'
                className={`${applyFieldClass} cursor-default bg-stone/50 text-ink-soft`}
                title='Email comes from your login and cannot be changed here'
              />
              <p className={applyHintClass}>Locked to your ORLA login.</p>
            </div>

            <div className='min-w-0 md:col-span-2'>
              <PhoneField
                id='delivery-phone'
                label='Mobile number'
                name='phone'
                value={form.phone}
                required
                variant='apply'
                onChange={phone => setForm(current => ({ ...current, phone }))}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className='grid gap-6'>
            <ChoiceGroup
              name='vehicleType'
              label='Vehicle type'
              required
              value={form.vehicleType}
              options={VEHICLE_TYPES}
              onChange={handleChange}
            />

            <div className='max-w-md'>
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
                placeholder='e.g. MH 12 AB 1234'
                className={applyFieldClass}
              />
              <p className={applyHintClass}>
                Pick your service city on the next step — we use it to match nearby orders.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <LocationFields
            idPrefix='delivery'
            variant='apply'
            country={form.country}
            state={form.state}
            city={form.city}
            area={form.addressLine2}
            society={form.addressLine1}
            postalCode={form.postalCode}
            required
            postalRequired
            postalMinLength={3}
            postalMaxLength={20}
            onChange={patch => setForm(current => ({ ...current, ...patch }))}
          />
        )}

        {step === 3 && (
          <div className='grid gap-5'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <ReviewCard title='Contact' onEdit={() => goToStep(0)}>
                <p className='text-base font-semibold'>{form.fullName}</p>
                <p className='mt-1 text-ink-soft'>{form.phone}</p>
                <p className='mt-1 break-all text-ink-soft'>{form.email}</p>
              </ReviewCard>

              <ReviewCard title='Vehicle' onEdit={() => goToStep(1)}>
                <p className='capitalize leading-relaxed'>
                  {form.vehicleType}
                  {form.vehicleNumber ? ` · ${form.vehicleNumber}` : ''}
                </p>
              </ReviewCard>

              <ReviewCard
                title='Address'
                onEdit={() => goToStep(2)}
                className='sm:col-span-2'
              >
                <p className='leading-relaxed'>{addressText}</p>
              </ReviewCard>
            </div>

            <div>
              <FieldLabel htmlFor='delivery-notes'>Notes (optional)</FieldLabel>
              <textarea
                id='delivery-notes'
                name='notes'
                rows={3}
                value={form.notes}
                onChange={handleChange}
                maxLength={1000}
                placeholder='Availability, preferred zones, anything we should know…'
                className={applyTextareaClass}
              />
            </div>

            <label className='flex cursor-pointer items-start gap-3 border border-line bg-ivory/40 p-4 text-sm leading-relaxed has-[:checked]:border-clay has-[:checked]:bg-clay/5'>
              <input
                type='checkbox'
                checked={confirmed}
                onChange={event => setConfirmed(event.target.checked)}
                required
                className='mt-0.5 size-5 shrink-0 accent-clay'
              />
              <span>
                I confirm these details are correct and I have read the{' '}
                <Link
                  to='/terms'
                  target='_blank'
                  className='font-semibold underline underline-offset-4 hover:text-clay'
                >
                  Terms of service
                </Link>
                .
              </span>
            </label>
          </div>
        )}
      </ApplyWizard>
    </>
  )
}

export default DeliveryApplication
