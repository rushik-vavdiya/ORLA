import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiCheck, FiCheckCircle, FiClock, FiSlash, FiXCircle } from 'react-icons/fi'
import Input from '../../../components/ui/Input.jsx'
import {
  applyForSellerThunk,
  getMySellerProfileThunk
} from '../redux/seller.thunk.js'

const STEPS = ['Store', 'Address', 'Review']

const emptyForm = {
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

// What the customer sees for each approval status
const STATUS_INFO = {
  pending: {
    icon: FiClock,
    color: 'bg-warn/10 text-warn',
    title: 'Application under review',
    text: 'Thanks for applying. Our team is reviewing your store and will approve it soon.'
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

const fieldClass =
  'min-h-12 w-full border border-line bg-ivory px-[13px] py-3 text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const labelClass = 'text-[11px] font-medium uppercase tracking-[.07em]'

const smallLabelClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const makeSlug = text =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const formatDate = date =>
  new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

// The numbered bar at the top: done steps get a tick, the current one is dark
const StepBar = ({ step }) => (
  <ol className='flex items-center' aria-label='Application steps'>
    {STEPS.map((label, index) => {
      const isDone = index < step
      const isCurrent = index === step

      return (
        <li key={label} className={`flex items-center ${index < STEPS.length - 1 ? 'flex-1' : ''}`}>
          <span className='flex items-center gap-3' aria-current={isCurrent ? 'step' : undefined}>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                isDone
                  ? 'border-clay bg-clay text-ivory'
                  : isCurrent
                    ? 'border-ink bg-ink text-ivory'
                    : 'border-line bg-white text-ink-soft'
              }`}
            >
              {isDone ? <FiCheck aria-hidden='true' className='size-4' /> : index + 1}
            </span>
            <span className={`hidden text-sm sm:block ${isCurrent ? 'font-semibold' : 'text-ink-soft'}`}>
              {label}
            </span>
          </span>
          {index < STEPS.length - 1 && (
            <span aria-hidden='true' className={`mx-3 h-px flex-1 sm:mx-4 ${isDone ? 'bg-clay' : 'bg-line'}`} />
          )}
        </li>
      )
    })}
  </ol>
)

const SellerApplication = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)

  const [profile, setProfile] = useState(null) // the user's seller application, if any
  const [checked, setChecked] = useState(false) // true once we know whether they applied
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(emptyForm)
  const [slugEdited, setSlugEdited] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Find out whether this user has already applied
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

  const handleChange = event => {
    const { name, value } = event.target

    // The store link follows the store name until the user types their own
    if (name === 'storeName' && !slugEdited) {
      setForm(current => ({ ...current, storeName: value, storeSlug: makeSlug(value) }))
      return
    }

    if (name === 'storeSlug') setSlugEdited(true)
    setForm(current => ({ ...current, [name]: value }))
  }

  const goToStep = number => {
    setError('')
    setStep(number)
  }

  const submitApplication = async () => {
    setSaving(true)
    setError('')

    const sellerData = {
      storeName: form.storeName,
      storeSlug: form.storeSlug,
      sellerType: form.sellerType,
      description: form.description,
      storeAddress: {
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country
      }
    }

    const result = await dispatch(applyForSellerThunk(sellerData))
    setSaving(false)

    if (result.error) {
      setError(result.payload || 'Unable to submit your application.')
      return
    }

    setProfile(result.payload.seller)
  }

  // Every step is a form: Next checks the fields of that step, the last step sends everything
  const handleSubmit = event => {
    event.preventDefault()

    if (step < STEPS.length - 1) {
      goToStep(step + 1)
    } else {
      submitApplication()
    }
  }

  if (!checked) {
    return (
      <div className='animate-pulse border border-line bg-white p-7' aria-hidden='true'>
        <div className='h-4 w-1/3 bg-stone/60' />
        <div className='mt-5 h-3 w-2/3 bg-stone/60' />
        <div className='mt-3 h-3 w-1/2 bg-stone/60' />
      </div>
    )
  }

  // Already applied: show where the application stands
  if (profile) {
    const info = STATUS_INFO[profile.approvalStatus] || STATUS_INFO.pending
    const Icon = info.icon

    return (
      <div className='border border-line bg-white p-5 sm:p-8'>
        <div className='flex items-start gap-4'>
          <span className={`grid size-12 shrink-0 place-items-center rounded-full ${info.color}`}>
            <Icon aria-hidden='true' className='size-6' />
          </span>
          <div>
            <h2 className='text-lg font-semibold'>{info.title}</h2>
            <p className='mt-1 text-sm leading-relaxed text-ink-soft'>{info.text}</p>
          </div>
        </div>

        <dl className='mt-6 grid gap-5 border-t border-line pt-6 text-sm sm:grid-cols-2'>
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

  // Only customers can apply (admins and sellers cannot)
  if (user?.role !== 'customer') {
    return (
      <p className='border border-line bg-white p-5 text-sm text-ink-soft sm:p-8'>
        Your account type cannot apply to become a seller.
      </p>
    )
  }

  const addressText = [form.addressLine1, form.addressLine2, form.city, form.state, form.postalCode, form.country]
    .filter(Boolean)
    .join(', ')

  return (
    <div className='border border-line bg-white'>
      <div className='border-b border-line px-5 py-6 sm:px-8'>
        <StepBar step={step} />
      </div>

      <form onSubmit={handleSubmit} className='grid gap-5 px-5 py-6 sm:px-8 sm:py-8'>
        {step === 0 && (
          <>
            <div>
              <h2 className='text-lg font-semibold tracking-[-0.02em]'>Tell us about your store</h2>
              <p className='mt-1 text-sm text-ink-soft'>This is how customers will find you.</p>
            </div>

            <Input id='seller-name' label='Store name' name='storeName' value={form.storeName} onChange={handleChange} required minLength={2} maxLength={100} />
            <Input
              id='seller-slug'
              label='Store link'
              name='storeSlug'
              value={form.storeSlug}
              onChange={handleChange}
              required
              pattern='[a-z0-9]+(-[a-z0-9]+)*'
              title='Lowercase letters, numbers and hyphens only'
            />

            <div className='grid gap-2'>
              <label htmlFor='seller-type' className={labelClass}>Seller type</label>
              <select id='seller-type' name='sellerType' value={form.sellerType} onChange={handleChange} className={fieldClass}>
                <option value='individual'>Individual</option>
                <option value='boutique'>Boutique</option>
                <option value='brand'>Brand</option>
              </select>
            </div>

            <div className='grid gap-2'>
              <label htmlFor='seller-description' className={labelClass}>About your store (optional)</label>
              <textarea
                id='seller-description'
                name='description'
                value={form.description}
                onChange={handleChange}
                rows={4}
                maxLength={1000}
                className={fieldClass}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <h2 className='text-lg font-semibold tracking-[-0.02em]'>Where is your store?</h2>
              <p className='mt-1 text-sm text-ink-soft'>Your business or pickup address.</p>
            </div>

            <Input id='seller-line1' label='Address line 1' name='addressLine1' value={form.addressLine1} onChange={handleChange} required maxLength={200} />
            <Input id='seller-line2' label='Address line 2 (optional)' name='addressLine2' value={form.addressLine2} onChange={handleChange} maxLength={200} />
            <div className='grid gap-4 sm:grid-cols-2'>
              <Input id='seller-city' label='City' name='city' value={form.city} onChange={handleChange} required />
              <Input id='seller-state' label='State' name='state' value={form.state} onChange={handleChange} />
              <Input id='seller-postal' label='Postal code' name='postalCode' value={form.postalCode} onChange={handleChange} maxLength={20} />
              <Input id='seller-country' label='Country' name='country' value={form.country} onChange={handleChange} required minLength={2} />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className='text-lg font-semibold tracking-[-0.02em]'>Review your application</h2>
              <p className='mt-1 text-sm text-ink-soft'>Check everything, then submit it for approval.</p>
            </div>

            <dl className='divide-y divide-line border border-line text-sm'>
              <div className='flex items-start justify-between gap-4 p-4'>
                <div className='min-w-0'>
                  <dt className={smallLabelClass}>Store</dt>
                  <dd className='mt-1 font-medium'>{form.storeName}</dd>
                  <dd className='text-ink-soft'>/{form.storeSlug} · <span className='capitalize'>{form.sellerType}</span></dd>
                  {form.description && <dd className='mt-2 text-ink-soft'>{form.description}</dd>}
                </div>
                <button type='button' onClick={() => goToStep(0)} className='shrink-0 text-xs font-semibold underline underline-offset-4 hover:text-clay'>
                  Edit
                </button>
              </div>
              <div className='flex items-start justify-between gap-4 p-4'>
                <div className='min-w-0'>
                  <dt className={smallLabelClass}>Address</dt>
                  <dd className='mt-1'>{addressText}</dd>
                </div>
                <button type='button' onClick={() => goToStep(1)} className='shrink-0 text-xs font-semibold underline underline-offset-4 hover:text-clay'>
                  Edit
                </button>
              </div>
            </dl>

            <p className='text-sm text-ink-soft'>
              After you submit, our team will review your store. You can sell once it is approved.
            </p>
          </>
        )}

        {error && (
          <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
            {error}
          </p>
        )}

        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5'>
          {step > 0 ? (
            <button
              type='button'
              onClick={() => goToStep(step - 1)}
              className='min-h-12 border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
            >
              Back
            </button>
          ) : (
            <span />
          )}

          <button
            type='submit'
            disabled={saving}
            className='min-h-12 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
          >
            {step < STEPS.length - 1 ? 'Next' : saving ? 'Submitting…' : 'Submit application'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default SellerApplication
