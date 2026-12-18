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
  applyForSellerThunk,
  getMySellerProfileThunk
} from '@shared/redux/thunks/seller.thunk.js'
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
    label: 'Store',
    short: 'Brand details',
    title: 'Your store',
    text: 'The name, link, and story customers will see on ORLA.'
  },
  {
    label: 'Address',
    short: 'Ship from',
    title: 'Store address',
    text: 'Where you work from or ship from — used for fulfilment context.'
  },
  {
    label: 'Review',
    short: 'Submit',
    title: 'Review & submit',
    text: 'Check everything once, then send your application to our team.'
  }
]

const SELLER_TYPES = [
  { value: 'individual', label: 'Individual', hint: 'Selling as yourself' },
  { value: 'boutique', label: 'Boutique', hint: 'Small curated shop' },
  { value: 'brand', label: 'Brand', hint: 'Established label' }
]

const emptyForm = {
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  storeName: '',
  storeSlug: '',
  sellerType: 'individual',
  description: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India'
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
    text: 'Thank you for applying. Our team is reviewing your store and will update your status here.'
  },
  approved: {
    icon: FiCheckCircle,
    color: 'bg-ok/10 text-ok',
    title: 'Your store is approved',
    text: 'You are now a seller on ORLA. Log out and back in to start using your seller account.'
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
    title: 'Store suspended',
    text: 'Your seller access is paused. Please contact support for help.'
  }
}

const smallLabelClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const makeSlug = text =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const SellerApplication = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)

  const [profile, setProfile] = useState(null)
  const [checked, setChecked] = useState(false)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(emptyForm)
  const [slugEdited, setSlugEdited] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [reapplying, setReapplying] = useState(false)

  useEffect(() => {
    let active = true

    dispatch(getMySellerProfileThunk()).then(result => {
      if (!active) return
      setProfile(result.payload?.seller || null)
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
      contactName: current.contactName || user.name || '',
      contactEmail: current.contactEmail || user.email || ''
    }))

    let active = true
    dispatch(getAddressesThunk()).then(result => {
      if (!active || result.error) return
      const phone = pickSavedPhone(result.payload)
      if (!phone) return
      setForm(current => ({
        ...current,
        contactPhone: current.contactPhone || phone
      }))
    })

    return () => {
      active = false
    }
  }, [dispatch, user])

  const handleChange = event => {
    const { name, value } = event.target

    if (name === 'storeName' && !slugEdited) {
      setForm(current => ({ ...current, storeName: value, storeSlug: makeSlug(value) }))
      return
    }

    if (name === 'storeSlug') setSlugEdited(true)
    setForm(current => ({ ...current, [name]: value }))
  }

  const goToStep = number => {
    setError('')
    setConfirmed(false)
    setStep(number)
  }

  const startReapply = () => {
    const address = profile.storeAddress || {}

    setForm({
      contactName: profile.contactName || user?.name || '',
      contactPhone: profile.contactPhone || '',
      contactEmail: profile.contactEmail || user?.email || '',
      storeName: profile.storeName || '',
      storeSlug: profile.storeSlug || '',
      sellerType: profile.sellerType || emptyForm.sellerType,
      description: profile.description || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || emptyForm.country
    })
    setSlugEdited(true)
    goToStep(0)
    setReapplying(true)
  }

  const submitApplication = async () => {
    setSaving(true)
    setError('')

    const result = await dispatch(
      applyForSellerThunk({
        contactName: form.contactName.trim(),
        contactPhone: form.contactPhone.trim(),
        contactEmail: (user?.email || form.contactEmail).trim(),
        storeName: form.storeName.trim(),
        storeSlug: form.storeSlug.trim(),
        sellerType: form.sellerType,
        description: form.description.trim(),
        storeAddress: {
          addressLine1: form.addressLine1.trim(),
          addressLine2: form.addressLine2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
          country: form.country.trim()
        }
      })
    )
    setSaving(false)

    if (result.error) {
      setError(result.payload || 'Unable to submit your application.')
      return
    }

    setProfile(result.payload.seller)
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
          profile.approvalStatus === 'rejected' && user?.role === 'customer' ? (
            <button
              type='button'
              onClick={startReapply}
              className='inline-flex min-h-12 items-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
            >
              Edit and apply again
            </button>
          ) : null
        }
      >
        {profile.approvalStatus === 'rejected' && (
          <div className='mb-6 border border-bad/30 bg-bad/5 px-4 py-4'>
            <h3 className={smallLabelClass}>Reason for rejection</h3>
            <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
              {profile.rejectionReason || 'No reason was recorded for this application.'}
            </p>
            {profile.reviewedAt && (
              <p className='mt-3 text-xs text-ink-soft'>
                Reviewed on {formatDate(profile.reviewedAt)}
              </p>
            )}
            <p className='mt-4 border-t border-bad/20 pt-4 text-sm text-ink-soft'>
              Questions?{' '}
              <Link
                to='/contact'
                className='font-semibold text-ink underline underline-offset-4 hover:text-clay'
              >
                Contact us
              </Link>
              .
            </p>
          </div>
        )}

        <ApplyMetaGrid
          items={[
            { label: 'Contact name', value: profile.contactName },
            { label: 'Mobile', value: profile.contactPhone },
            { label: 'Email', value: profile.contactEmail },
            { label: 'Store name', value: profile.storeName },
            { label: 'Store link', value: `/${profile.storeSlug}` },
            { label: 'Seller type', value: profile.sellerType || 'Seller' },
            { label: 'Applied on', value: formatDate(profile.createdAt) }
          ]}
        />
      </ApplyStatusCard>
    )
  }

  if (user?.role !== 'customer') {
    return (
      <ApplyStatusCard
        icon={FiSlash}
        toneClass='bg-stone text-ink-soft'
        title='Not available'
        text='Your account type cannot apply to become a seller.'
      />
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
              {profile.rejectionReason || 'No reason was recorded for this application.'}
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
              <FieldLabel htmlFor='seller-contact-name' required>
                Full name
              </FieldLabel>
              <input
                id='seller-contact-name'
                name='contactName'
                value={form.contactName}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={80}
                autoComplete='name'
                className={applyFieldClass}
              />
            </div>

            <div className='min-w-0'>
              <FieldLabel htmlFor='seller-contact-email' required>
                Email
              </FieldLabel>
              <input
                id='seller-contact-email'
                name='contactEmail'
                type='email'
                value={form.contactEmail}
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
                id='seller-contact-phone'
                label='Mobile number'
                name='contactPhone'
                value={form.contactPhone}
                required
                variant='apply'
                onChange={contactPhone =>
                  setForm(current => ({ ...current, contactPhone }))
                }
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className='grid gap-6'>
            <div className='grid gap-5 md:grid-cols-2'>
              <div className='min-w-0'>
                <FieldLabel htmlFor='seller-name' required>
                  Store name
                </FieldLabel>
                <input
                  id='seller-name'
                  name='storeName'
                  value={form.storeName}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={100}
                  className={applyFieldClass}
                />
              </div>

              <div className='min-w-0'>
                <FieldLabel htmlFor='seller-slug' required>
                  Store link
                </FieldLabel>
                <input
                  id='seller-slug'
                  name='storeSlug'
                  value={form.storeSlug}
                  onChange={handleChange}
                  required
                  pattern='[a-z0-9]+(-[a-z0-9]+)*'
                  title='Lowercase letters, numbers and hyphens only'
                  aria-describedby='seller-slug-preview'
                  className={applyFieldClass}
                />
                <p id='seller-slug-preview' className={`${applyHintClass} truncate`}>
                  orla.app/sellers/
                  <span className='font-semibold text-ink'>
                    {form.storeSlug || 'your-store'}
                  </span>
                </p>
              </div>
            </div>

            <ChoiceGroup
              name='sellerType'
              label='Seller type'
              required
              value={form.sellerType}
              options={SELLER_TYPES}
              onChange={handleChange}
            />

            <div>
              <div className='mb-2 flex items-baseline justify-between gap-3'>
                <FieldLabel htmlFor='seller-description' required>
                  About your store
                </FieldLabel>
                <span aria-hidden='true' className='text-xs tabular-nums text-ink-soft'>
                  {form.description.length} / 1000
                </span>
              </div>
              <textarea
                id='seller-description'
                name='description'
                value={form.description}
                onChange={handleChange}
                required
                minLength={10}
                maxLength={1000}
                rows={5}
                placeholder='What do you sell, and what makes it yours?'
                className={applyTextareaClass}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <LocationFields
            idPrefix='seller'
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
                <p className='text-base font-semibold'>{form.contactName}</p>
                <p className='mt-1 text-ink-soft'>{form.contactPhone}</p>
                <p className='mt-1 break-all text-ink-soft'>{form.contactEmail}</p>
              </ReviewCard>

              <ReviewCard title='Store' onEdit={() => goToStep(1)}>
                <p className='text-base font-semibold'>{form.storeName}</p>
                <p className='mt-1 break-all text-ink-soft'>/sellers/{form.storeSlug}</p>
                <p className='mt-3 inline-block border border-line bg-white px-2.5 py-1 text-xs font-medium capitalize'>
                  {form.sellerType}
                </p>
                {form.description && (
                  <p className='mt-3 break-words text-ink-soft'>{form.description}</p>
                )}
              </ReviewCard>

              <ReviewCard
                title='Address'
                onEdit={() => goToStep(2)}
                className='sm:col-span-2'
              >
                <p className='leading-relaxed'>{addressText}</p>
              </ReviewCard>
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
                I confirm these store details are correct and I have read the{' '}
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

export default SellerApplication
