import { useState } from 'react'
import { FiBriefcase, FiCheck, FiHome, FiMapPin, FiX } from 'react-icons/fi'
import { useDispatch } from 'react-redux'
import Input from '../common/Input.jsx'
import { createAddressThunk, updateAddressThunk } from '@shared/redux/thunks/address.thunk.js'

const emptyForm = {
  label: 'home',
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false
}

const TYPES = [
  { value: 'home', label: 'Home', text: 'All day', icon: FiHome },
  { value: 'work', label: 'Work', text: 'Office hours', icon: FiBriefcase },
  { value: 'other', label: 'Other', text: 'Elsewhere', icon: FiMapPin }
]

// A numbered block of the form
const Section = ({ number, title, children }) => (
  <fieldset className='grid gap-4'>
    <legend className='mb-4 flex w-full items-center gap-3'>
      <span className='grid size-7 place-items-center rounded-full bg-ink text-[11px] font-semibold text-ivory'>{number}</span>
      <span className='text-[12px] font-semibold uppercase tracking-[0.14em]'>{title}</span>
      <span aria-hidden='true' className='h-px flex-1 bg-line' />
    </legend>
    {children}
  </fieldset>
)

// Shows the parcel label as the fields are typed
const LabelPreview = ({ form }) => {
  const cityLine = [form.city, form.state, form.postalCode].filter(Boolean).join(', ')

  return (
    <aside aria-hidden='true' className='hidden bg-ivory p-7 @3xl:block'>
      <div className='sticky top-28'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-soft'>Delivery label</p>
        <div className='mt-4 border border-dashed border-ink/30 bg-white p-5 shadow-[0_16px_32px_-24px_rgba(23,22,20,0.5)]'>
          <span className='inline-block bg-ink px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory'>{form.label}</span>
          <p className='mt-4 break-words text-base font-semibold'>{form.fullName || 'Full name'}</p>
          <p className='mt-2 break-words text-sm leading-6 text-ink-soft'>
            {form.addressLine1 || 'Street address'}
            {form.addressLine2 && <><br />{form.addressLine2}</>}
            <br />
            {cityLine || 'City, state, postal code'}
            <br />
            {form.country}
          </p>
          <p className='mt-4 border-t border-dashed border-ink/30 pt-3 text-sm tabular-nums'>{form.phone || 'Phone number'}</p>
        </div>
      </div>
    </aside>
  )
}

// Adds a new address, or edits one when `address` is given
const AddressForm = ({ address, onDone, onCancel }) => {
  const dispatch = useDispatch()
  const [form, setForm] = useState({ ...emptyForm, ...address })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleChange = event => {
    const { name, value, type, checked } = event.target
    setForm(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')

    const { label, fullName, phone, addressLine1, addressLine2, city, state, postalCode, country } = form
    const data = { label, fullName, phone, addressLine1, addressLine2, city, state, postalCode, country }

    // The default is only ever switched on, never off
    if (form.isDefault && !address?.isDefault) data.isDefault = true

    const result = await dispatch(
      address
        ? updateAddressThunk({ addressId: address._id, data })
        : createAddressThunk(data)
    )

    setSaving(false)

    if (result.error) {
      setError(result.payload || 'Unable to save this address.')
      return
    }

    // The fresh address list, so the caller can pick the new address
    onDone(result.payload)
  }

  return (
    <div className='@container'>
      <div className='grid overflow-hidden border border-line bg-white shadow-[0_24px_60px_-40px_rgba(23,22,20,0.35)] @3xl:grid-cols-[minmax(0,1fr)_300px]'>
        <form onSubmit={handleSubmit} className='@container grid min-w-0 content-start gap-7 p-5 sm:p-8'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h3 className='font-display text-2xl font-semibold tracking-[-0.03em]'>{address ? 'Edit address' : 'Add a new address'}</h3>
              <p className='mt-1 text-sm text-ink-soft'>Everything is required except address line 2.</p>
            </div>
            <button
              type='button'
              onClick={onCancel}
              aria-label='Close form'
              className='grid size-10 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
            >
              <FiX aria-hidden='true' className='size-5' />
            </button>
          </div>

          <Section number='1' title='Save as'>
            <div className='grid gap-3 @md:grid-cols-3'>
              {TYPES.map(({ value, label, text, icon: Icon }) => (
                <label
                  key={value}
                  className='group relative flex cursor-pointer items-center gap-3 border border-line bg-ivory/60 p-3.5 transition-colors hover:border-ink/40 has-[:checked]:border-clay has-[:checked]:bg-clay/5 has-[:checked]:shadow-[inset_0_0_0_1px_var(--clay)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay'
                >
                  <input type='radio' name='label' value={value} checked={form.label === value} onChange={handleChange} className='sr-only' />
                  <Icon aria-hidden='true' className='size-5 shrink-0 text-clay' />
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold'>{label}</span>
                    <span className='block text-xs text-ink-soft'>{text}</span>
                  </span>
                  <span aria-hidden='true' className='grid size-5 shrink-0 place-items-center border border-ink/30 bg-white text-transparent group-has-[:checked]:border-clay group-has-[:checked]:bg-clay group-has-[:checked]:text-ivory'>
                    <FiCheck className='size-3.5' strokeWidth={3} />
                  </span>
                </label>
              ))}
            </div>
          </Section>

          <Section number='2' title='Contact'>
            <div className='grid gap-4 @md:grid-cols-2'>
              <Input id='addr-name' label='Full name' name='fullName' value={form.fullName} onChange={handleChange} required maxLength={100} autoComplete='name' />
              <Input id='addr-phone' label='Phone' name='phone' type='tel' value={form.phone} onChange={handleChange} required autoComplete='tel' />
            </div>
          </Section>

          <Section number='3' title='Delivery address'>
            <Input id='addr-line1' label='Address line 1' name='addressLine1' value={form.addressLine1} onChange={handleChange} required maxLength={200} autoComplete='address-line1' placeholder='House number and street' />
            <Input id='addr-line2' label='Address line 2 (optional)' name='addressLine2' value={form.addressLine2} onChange={handleChange} maxLength={200} autoComplete='address-line2' placeholder='Area or landmark' />
            <div className='grid gap-4 @md:grid-cols-2'>
              <Input id='addr-city' label='City' name='city' value={form.city} onChange={handleChange} required autoComplete='address-level2' />
              <Input id='addr-state' label='State' name='state' value={form.state} onChange={handleChange} required autoComplete='address-level1' />
              <Input id='addr-postal' label='Postal code' name='postalCode' value={form.postalCode} onChange={handleChange} required minLength={3} maxLength={12} autoComplete='postal-code' />
              <Input id='addr-country' label='Country' name='country' value={form.country} onChange={handleChange} required autoComplete='country-name' />
            </div>
          </Section>

          {address?.isDefault ? (
            <p className='flex items-center gap-2 text-sm text-ink-soft'><FiCheck aria-hidden='true' className='size-4 text-clay' />This is your default address.</p>
          ) : (
            <label className='flex cursor-pointer items-center gap-3 border border-line p-4 text-sm has-[:checked]:border-clay has-[:checked]:bg-clay/5'>
              <input type='checkbox' name='isDefault' checked={form.isDefault} onChange={handleChange} className='size-5 shrink-0 accent-clay' />
              Make this my default address
            </label>
          )}

          {error && (
            <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
              {error}
            </p>
          )}

          <div className='flex flex-wrap justify-end gap-3 border-t border-line pt-6'>
            <button
              type='button'
              onClick={onCancel}
              className='min-h-12 border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={saving}
              className='min-h-12 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
            >
              {saving ? 'Saving…' : address ? 'Save changes' : 'Save address'}
            </button>
          </div>
        </form>
        <LabelPreview form={form} />
      </div>
    </div>
  )
}

export default AddressForm
