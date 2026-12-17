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
  applyFieldClass,
  applyHintClass
} from './ApplyWizard.jsx'
import {
  applyForSellerThunk,
  getMySellerProfileThunk
} from '@shared/redux/thunks/seller.thunk.js'
import { getAddressesThunk } from '@shared/redux/thunks/address.thunk.js'
import { formatDate } from '@shared/utils/format.js'

const STEPS = [
  { label: 'Contact', title: 'Your contact', text: 'Filled from your login — edit if needed.' },
  { label: 'Store', title: 'Your store', text: 'The name customers will see on ORLA.' },
  { label: 'Address', title: 'Store address', text: 'Where you work from or ship from.' },
  { label: 'Review', title: 'Review & submit', text: 'Check everything, then send your application.' }
]

const SELLER_TYPES = [
  { value: 'individual', label: 'Individual' },
  { value: 'boutique', label: 'Boutique' },
  { value: 'brand', label: 'Brand' }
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
      <div className='animate-pulse rounded-xl border border-line bg-white p-7' aria-hidden='true'>
        <div className='h-4 w-1/3 bg-stone/60' />
        <div className='mt-5 h-3 w-2/3 bg-stone/60' />
        <div className='mt-3 h-3 w-1/2 bg-stone/60' />
      </div>
    )
  }

  if (profile && !reapplying) {
    const info = STATUS_INFO[profile.approvalStatus] || STATUS_INFO.pending
    const Icon = info.icon

    return (
      <div className='rounded-xl border border-line bg-white p-5 sm:p-8'>
        <div className='flex items-start gap-4'>
          <span className={`grid size-12 shrink-0 place-items-center rounded-full ${info.color}`}>
            <Icon aria-hidden='true' className='size-6' />
          </span>
          <div>
            <h2 className='text-lg font-semibold'>{info.title}</h2>
            <p className='mt-1 text-sm leading-relaxed text-ink-soft'>{info.text}</p>
          </div>
        </div>

        {profile.approvalStatus === 'rejected' && (
          <div className='mt-6 border border-bad/30 bg-bad/5 p-4 sm:p-5'>
            <h3 className={smallLabelClass}>Reason for rejection</h3>
            <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
              {profile.rejectionReason || 'No reason was recorded for this application.'}
            </p>
            {profile.reviewedAt && (
              <p className='mt-3 text-xs text-ink-soft'>Reviewed on {formatDate(profile.reviewedAt)}</p>
            )}
            {user?.role === 'customer' && (
              <button
                type='button'
                onClick={startReapply}
                className='mt-4 min-h-12 bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
              >
                Edit and apply again
              </button>
            )}
            <p className='mt-4 border-t border-bad/20 pt-4 text-sm text-ink-soft'>
              Questions about this decision?{' '}
              <Link to='/contact' className='font-semibold text-ink underline underline-offset-4 hover:text-clay'>
                Contact us
              </Link>
              .
            </p>
          </div>
        )}

        <dl className='mt-6 grid gap-5 border-t border-line pt-6 text-sm sm:grid-cols-2'>
          <div>
            <dt className={smallLabelClass}>Contact name</dt>
            <dd className='mt-1 font-medium'>{profile.contactName || '—'}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Mobile</dt>
            <dd className='mt-1 font-medium'>{profile.contactPhone || '—'}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Email</dt>
            <dd className='mt-1 font-medium'>{profile.contactEmail || '—'}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Store name</dt>
            <dd className='mt-1 font-medium'>{profile.storeName}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Store link</dt>
            <dd className='mt-1 font-medium'>/{profile.storeSlug}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Seller type</dt>
            <dd className='mt-1 font-medium capitalize'>{profile.sellerType || 'Seller'}</dd>
          </div>
          <div>
            <dt className={smallLabelClass}>Applied on</dt>
            <dd className='mt-1 font-medium'>{formatDate(profile.createdAt)}</dd>
          </div>
        </dl>
      </div>
    )
  }

  if (user?.role !== 'customer') {
    return (
      <p className='rounded-xl border border-line bg-white p-5 text-sm text-ink-soft sm:p-8'>
        Your account type cannot apply to become a seller.
      </p>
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
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            <div>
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
                className={applyFieldClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor='seller-contact-phone' required>
                Mobile number
              </FieldLabel>
              <input
                id='seller-contact-phone'
                name='contactPhone'
                type='tel'
                value={form.contactPhone}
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
                className={`${applyFieldClass} cursor-default bg-stone/40 text-ink-soft`}
                title='Email comes from your login and cannot be changed here'
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='lg:col-span-2'>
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

            <div>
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
                /sellers/<span className='font-semibold text-ink'>{form.storeSlug || 'your-store'}</span>
              </p>
            </div>

            <div>
              <FieldLabel htmlFor='seller-type' required>
                Seller type
              </FieldLabel>
              <select
                id='seller-type'
                name='sellerType'
                value={form.sellerType}
                onChange={handleChange}
                required
                className={applyFieldClass}
              >
                {SELLER_TYPES.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className='sm:col-span-2 lg:col-span-4'>
              <div className='mb-1.5 flex items-baseline justify-between gap-3'>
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
                rows={4}
                placeholder='What do you sell, and what makes it yours?'
                className={`${applyFieldClass} min-h-[120px] resize-y`}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='sm:col-span-2'>
              <FieldLabel htmlFor='seller-line1' required>
                Street address
              </FieldLabel>
              <input
                id='seller-line1'
                name='addressLine1'
                value={form.addressLine1}
                onChange={handleChange}
                required
                maxLength={200}
                className={applyFieldClass}
              />
            </div>

            <div className='sm:col-span-2'>
              <FieldLabel htmlFor='seller-line2'>Address line 2</FieldLabel>
              <input
                id='seller-line2'
                name='addressLine2'
                value={form.addressLine2}
                onChange={handleChange}
                maxLength={200}
                placeholder='optional'
                className={applyFieldClass}
              />
            </div>

            <div>
              <FieldLabel htmlFor='seller-country' required>
                Country
              </FieldLabel>
              <input
                id='seller-country'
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
              <FieldLabel htmlFor='seller-state' required>
                State / region
              </FieldLabel>
              <input
                id='seller-state'
                name='state'
                value={form.state}
                onChange={handleChange}
                required
                maxLength={100}
                className={applyFieldClass}
              />
            </div>

            <div>
              <FieldLabel htmlFor='seller-city' required>
                City
              </FieldLabel>
              <input
                id='seller-city'
                name='city'
                value={form.city}
                onChange={handleChange}
                required
                maxLength={100}
                className={applyFieldClass}
              />
            </div>

            <div>
              <FieldLabel htmlFor='seller-postal' required>
                Postal code
              </FieldLabel>
              <input
                id='seller-postal'
                name='postalCode'
                value={form.postalCode}
                onChange={handleChange}
                required
                maxLength={20}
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
                      <b className='block text-base font-semibold'>{form.contactName}</b>
                      <span className='mt-1 block text-ink-soft'>{form.contactPhone}</span>
                      <span className='mt-1 block break-all text-ink-soft'>{form.contactEmail}</span>
                    </>
                  )
                },
                {
                  title: 'Store',
                  target: 1,
                  lines: (
                    <>
                      <b className='block text-base font-semibold'>{form.storeName}</b>
                      <span className='mt-1 block break-all text-ink-soft'>/sellers/{form.storeSlug}</span>
                      <span className='mt-2 inline-block border border-line bg-white px-2.5 py-1 text-xs font-medium capitalize'>
                        {form.sellerType}
                      </span>
                      {form.description && (
                        <span className='mt-3 block break-words text-ink-soft'>{form.description}</span>
                      )}
                    </>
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

            <label className='flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4 text-sm leading-relaxed has-[:checked]:border-clay has-[:checked]:bg-clay/5'>
              <input
                type='checkbox'
                checked={confirmed}
                onChange={event => setConfirmed(event.target.checked)}
                required
                className='mt-0.5 size-5 shrink-0 accent-clay'
              />
              <span>
                I confirm these store details are correct and I have read the{' '}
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

export default SellerApplication
