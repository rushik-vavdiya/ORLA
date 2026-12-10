import { useState } from 'react'
import { FiX } from 'react-icons/fi'
import { useDispatch } from 'react-redux'
import Input from '../../../components/ui/Input.jsx'
import { createAddressThunk, updateAddressThunk } from '../redux/address.thunk.js'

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

const selectClass =
  'min-h-12 w-full border border-line bg-ivory px-[13px] py-3 text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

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

    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className='grid gap-5 border border-line bg-white p-5 sm:p-7'>
      <div className='flex items-start justify-between gap-4 border-b border-line pb-4'>
        <div>
          <h3 className='text-base font-semibold'>{address ? 'Edit address' : 'Add a new address'}</h3>
          <p className='mt-1 text-xs text-ink-soft'>Everything is required except address line 2.</p>
        </div>
        <button
          type='button'
          onClick={onCancel}
          aria-label='Close form'
          className='grid size-9 place-items-center text-ink-soft transition-colors hover:text-ink'
        >
          <FiX aria-hidden='true' className='size-5' />
        </button>
      </div>

      <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Contact</p>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Input id='addr-name' label='Full name' name='fullName' value={form.fullName} onChange={handleChange} required maxLength={100} autoComplete='name' />
        <Input id='addr-phone' label='Phone' name='phone' type='tel' value={form.phone} onChange={handleChange} required autoComplete='tel' />
      </div>

      <p className='mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Delivery address</p>
      <Input id='addr-line1' label='Address line 1' name='addressLine1' value={form.addressLine1} onChange={handleChange} required maxLength={200} autoComplete='address-line1' />
      <Input id='addr-line2' label='Address line 2 (optional)' name='addressLine2' value={form.addressLine2} onChange={handleChange} maxLength={200} autoComplete='address-line2' />

      <div className='grid gap-4 sm:grid-cols-2'>
        <Input id='addr-city' label='City' name='city' value={form.city} onChange={handleChange} required autoComplete='address-level2' />
        <Input id='addr-state' label='State' name='state' value={form.state} onChange={handleChange} required autoComplete='address-level1' />
        <Input id='addr-postal' label='Postal code' name='postalCode' value={form.postalCode} onChange={handleChange} required minLength={3} maxLength={12} autoComplete='postal-code' />
        <Input id='addr-country' label='Country' name='country' value={form.country} onChange={handleChange} required autoComplete='country-name' />
      </div>

      <p className='mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Preferences</p>
      <div className='grid gap-2'>
        <label htmlFor='addr-label' className='text-[11px] font-medium uppercase tracking-[.07em]'>
          Address type
        </label>
        <select id='addr-label' name='label' value={form.label} onChange={handleChange} className={selectClass}>
          <option value='home'>Home</option>
          <option value='work'>Work</option>
          <option value='other'>Other</option>
        </select>
      </div>

      {address?.isDefault ? (
        <p className='text-sm text-ink-soft'>This is your default address.</p>
      ) : (
        <label className='flex items-center gap-3 text-sm'>
          <input type='checkbox' name='isDefault' checked={form.isDefault} onChange={handleChange} className='size-4 accent-ink' />
          Make this my default address
        </label>
      )}

      {error && (
        <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='flex flex-wrap gap-3 border-t border-line pt-5'>
        <button
          type='submit'
          disabled={saving}
          className='min-h-12 bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
        >
          {saving ? 'Saving…' : address ? 'Save changes' : 'Save address'}
        </button>
        <button
          type='button'
          onClick={onCancel}
          className='min-h-12 border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default AddressForm
