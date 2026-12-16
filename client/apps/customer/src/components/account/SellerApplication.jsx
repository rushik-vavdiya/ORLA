import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiCheck, FiCheckCircle, FiClock, FiShoppingBag, FiSlash, FiTag, FiUser, FiXCircle } from 'react-icons/fi'
import Input from '../common/Input.jsx'
import {
  applyForSellerThunk,
  getMySellerProfileThunk
} from '@shared/redux/thunks/seller.thunk.js'
import { formatDate } from '@shared/utils/format.js'

const STEPS = [
  { label: 'Your store', hint: 'Name, link and type' },
  { label: 'Address', hint: 'Where you work from' },
  { label: 'Review', hint: 'Check and submit' }
]

const SELLER_TYPES = [
  { value: 'individual', label: 'Individual', text: 'You make or sell pieces on your own.', icon: FiUser },
  { value: 'boutique', label: 'Boutique', text: 'You run a shop with a chosen selection.', icon: FiShoppingBag },
  { value: 'brand', label: 'Brand', text: 'You sell a label of your own.', icon: FiTag }
]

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

// Done steps get a tick, the current one is dark. A row on phones, a column on wide screens.
const StepList = ({ step }) => (
  <ol className='flex justify-between gap-2 lg:flex-col lg:justify-start lg:gap-0' aria-label='Application steps'>
    {STEPS.map(({ label, hint }, index) => {
      const isDone = index < step
      const isCurrent = index === step

      return (
        <li key={label} className='relative lg:pb-9 lg:last:pb-0'>
          {index < STEPS.length - 1 && (
            <span aria-hidden='true' className={`absolute left-[17px] top-9 hidden h-[calc(100%-36px)] w-px lg:block ${isDone ? 'bg-clay' : 'bg-ivory/20'}`} />
          )}
          <span className='flex items-center gap-3 lg:gap-4' aria-current={isCurrent ? 'step' : undefined}>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                isDone
                  ? 'border-clay bg-clay text-ivory'
                  : isCurrent
                    ? 'border-ivory bg-ivory text-ink'
                    : 'border-ivory/30 text-ivory/60'
              }`}
            >
              {isDone ? <FiCheck aria-hidden='true' className='size-4' /> : index + 1}
            </span>
            <span className={isCurrent ? 'block' : 'hidden sm:block'}>
              <span className={`block text-sm font-semibold ${isCurrent ? 'text-ivory' : 'text-ivory/60'}`}>{label}</span>
              <span className='hidden text-xs text-ivory/50 lg:block'>{hint}</span>
            </span>
          </span>
        </li>
      )
    })}
  </ol>
)

const StepTitle = ({ title, text }) => (
  <div>
    <h2 className='font-display text-[clamp(22px,2.4vw,28px)] font-semibold tracking-[-0.03em]'>{title}</h2>
    <p className='mt-1 text-sm text-ink-soft'>{text}</p>
  </div>
)

// The square tick shown inside the choice boxes
const Tick = () => (
  <span
    aria-hidden='true'
    className='grid size-5 shrink-0 place-items-center border border-ink/30 bg-white text-transparent transition-colors peer-checked:border-clay peer-checked:bg-clay peer-checked:text-ivory peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay'
  >
    <FiCheck className='size-3.5' strokeWidth={3} />
  </span>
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
  const [confirmed, setConfirmed] = useState(false)
  const [reapplying, setReapplying] = useState(false) // editing a rejected application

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
    setConfirmed(false)
    setStep(number)
  }

  // Opens the form again, filled with what was sent last time
  const startReapply = () => {
    const address = profile.storeAddress || {}

    setForm({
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
    setSlugEdited(true) // keep their store link when they change the name
    goToStep(0)
    setReapplying(true)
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
    setReapplying(false)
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
  if (profile && !reapplying) {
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
              <Link to='/contact' className='font-semibold text-ink underline underline-offset-4 hover:text-clay'>Contact us</Link>.
            </p>
          </div>
        )}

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
    <>
    {reapplying && (
      <div className='mb-4 flex flex-wrap items-start justify-between gap-4 border border-bad/30 bg-bad/5 p-4 sm:p-5'>
        <div className='min-w-0'>
          <h2 className={smallLabelClass}>Please fix this before sending again</h2>
          <p className='mt-2 whitespace-pre-line break-words text-sm leading-relaxed'>
            {profile.rejectionReason || 'No reason was recorded for this application.'}
          </p>
        </div>
        <button type='button' onClick={() => setReapplying(false)} className='text-xs font-semibold underline underline-offset-4 hover:text-clay'>
          Cancel
        </button>
      </div>
    )}
    <div className='grid overflow-hidden border border-line bg-white shadow-[0_24px_60px_-40px_rgba(23,22,20,0.35)] lg:grid-cols-[280px_minmax(0,1fr)]'>
      <aside className='flex flex-col gap-10 bg-ink px-5 py-6 text-ivory sm:px-8 lg:py-10'>
        <StepList step={step} />
        <p className='mt-auto hidden border-t border-ivory/15 pt-6 text-[13px] leading-relaxed text-ivory/60 lg:block'>
          Our team reviews every application. You can start selling once your store is approved.
        </p>
      </aside>

      <form onSubmit={handleSubmit} className='flex min-w-0 flex-col gap-6 px-5 py-7 sm:px-10 sm:py-10'>
        {step === 0 && (
          <>
            <StepTitle title='Tell us about your store' text='This is how customers will find you.' />

            <div className='grid gap-5 sm:grid-cols-2'>
              <Input wrapperClassName='grid content-start gap-2' id='seller-name' label='Store name' name='storeName' value={form.storeName} onChange={handleChange} required minLength={2} maxLength={100} />
              <div className='grid content-start gap-2'>
                <Input
                  id='seller-slug'
                  label='Store link'
                  name='storeSlug'
                  value={form.storeSlug}
                  onChange={handleChange}
                  required
                  pattern='[a-z0-9]+(-[a-z0-9]+)*'
                  title='Lowercase letters, numbers and hyphens only'
                  aria-describedby='seller-slug-preview'
                />
                <p id='seller-slug-preview' className='truncate text-xs text-ink-soft'>
                  Your page: /sellers/<b className='font-semibold text-ink'>{form.storeSlug || 'your-store'}</b>
                </p>
              </div>
            </div>

            <fieldset>
              <legend className={`${labelClass} mb-3`}>Seller type</legend>
              <div className='grid gap-3 sm:grid-cols-3'>
                {SELLER_TYPES.map(({ value, label, text, icon: Icon }) => (
                  <label
                    key={value}
                    className='relative cursor-pointer border border-line bg-ivory/60 p-4 transition-colors hover:border-ink/40 has-[:checked]:border-clay has-[:checked]:bg-clay/5 has-[:checked]:shadow-[inset_0_0_0_1px_var(--clay)]'
                  >
                    <input
                      type='radio'
                      name='sellerType'
                      value={value}
                      checked={form.sellerType === value}
                      onChange={handleChange}
                      className='peer sr-only'
                    />
                    <span className='absolute right-3 top-3 peer-checked:[&>span]:border-clay peer-checked:[&>span]:bg-clay peer-checked:[&>span]:text-ivory peer-focus-visible:[&>span]:outline-2 peer-focus-visible:[&>span]:outline-offset-2 peer-focus-visible:[&>span]:outline-clay'>
                      <Tick />
                    </span>
                    <Icon aria-hidden='true' className='size-6 text-clay' />
                    <span className='mt-3 block text-sm font-semibold'>{label}</span>
                    <span className='mt-1 block text-xs leading-relaxed text-ink-soft'>{text}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className='grid gap-2'>
              <div className='flex items-baseline justify-between gap-3'>
                <label htmlFor='seller-description' className={labelClass}>About your store (optional)</label>
                <span aria-hidden='true' className='text-xs tabular-nums text-ink-soft'>{form.description.length} / 1000</span>
              </div>
              <textarea
                id='seller-description'
                name='description'
                value={form.description}
                onChange={handleChange}
                rows={4}
                maxLength={1000}
                placeholder='What do you sell, and what makes it yours?'
                className={fieldClass}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <StepTitle title='Where is your store?' text='Your business or pickup address.' />

            <Input id='seller-line1' label='Address line 1' name='addressLine1' value={form.addressLine1} onChange={handleChange} required maxLength={200} />
            <Input id='seller-line2' label='Address line 2 (optional)' name='addressLine2' value={form.addressLine2} onChange={handleChange} maxLength={200} />
            <div className='grid gap-5 sm:grid-cols-2'>
              <Input id='seller-city' label='City' name='city' value={form.city} onChange={handleChange} required />
              <Input id='seller-state' label='State' name='state' value={form.state} onChange={handleChange} />
              <Input id='seller-postal' label='Postal code' name='postalCode' value={form.postalCode} onChange={handleChange} maxLength={20} />
              <Input id='seller-country' label='Country' name='country' value={form.country} onChange={handleChange} required minLength={2} />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <StepTitle title='Review your application' text='Check everything, then submit it for approval.' />

            <dl className='grid gap-3 text-sm sm:grid-cols-2'>
              {[
                {
                  title: 'Store',
                  target: 0,
                  lines: [
                    <b key='name' className='block text-base font-semibold'>{form.storeName}</b>,
                    <span key='link' className='block break-all text-ink-soft'>/sellers/{form.storeSlug}</span>,
                    <span key='type' className='mt-2 inline-block border border-line bg-white px-2.5 py-1 text-xs font-medium capitalize'>{form.sellerType}</span>,
                    form.description && <span key='about' className='mt-3 block break-words text-ink-soft'>{form.description}</span>
                  ]
                },
                { title: 'Address', target: 1, lines: [<span key='address' className='block leading-relaxed'>{addressText}</span>] }
              ].map(card => (
                <div key={card.title} className='border border-line bg-ivory/60 p-5'>
                  <dt className='mb-3 flex items-center justify-between gap-3 border-b border-line pb-3'>
                    <span className={smallLabelClass}>{card.title}</span>
                    <button type='button' onClick={() => goToStep(card.target)} className='text-xs font-semibold underline underline-offset-4 hover:text-clay'>
                      Edit
                    </button>
                  </dt>
                  <dd className='min-w-0'>{card.lines}</dd>
                </div>
              ))}
            </dl>

            <label className='flex cursor-pointer items-start gap-3 border border-line p-4 text-sm leading-relaxed has-[:checked]:border-clay has-[:checked]:bg-clay/5'>
              <input type='checkbox' checked={confirmed} onChange={event => setConfirmed(event.target.checked)} required className='mt-0.5 size-5 shrink-0 accent-clay' />
              <span>
                I confirm these store details are correct and I have read the{' '}
                <Link to='/terms' target='_blank' className='font-semibold underline underline-offset-4 hover:text-clay'>Terms of service</Link>.
              </span>
            </label>
          </>
        )}

        {error && (
          <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
            {error}
          </p>
        )}

        <div className='mt-auto flex items-center justify-between gap-3 border-t border-line pt-6'>
          {step > 0 ? (
            <button
              type='button'
              onClick={() => goToStep(step - 1)}
              className='min-h-12 border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
            >
              Back
            </button>
          ) : (
            <span className='text-xs text-ink-soft'>Step 1 of {STEPS.length}</span>
          )}

          <button
            type='submit'
            disabled={saving}
            className='min-h-12 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
          >
            {step < STEPS.length - 1 ? 'Continue →' : saving ? 'Submitting…' : 'Submit application'}
          </button>
        </div>
      </form>
    </div>
    </>
  )
}

export default SellerApplication
