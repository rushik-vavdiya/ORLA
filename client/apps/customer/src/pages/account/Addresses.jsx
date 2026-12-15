import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiBriefcase, FiCheck, FiEdit2, FiHome, FiMapPin, FiPlus, FiTrash2 } from 'react-icons/fi'
import {
  deleteAddressThunk,
  getAddressesThunk,
  updateAddressThunk
} from '@shared/redux/thunks/address.thunk.js'
import AddressForm from '../../components/account/AddressForm.jsx'
import AddressLines from '../../components/account/AddressLines.jsx'

const MAX_ADDRESSES = 10

const labelIcons = { home: FiHome, work: FiBriefcase, other: FiMapPin }

const actionClass =
  'inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft transition-colors hover:text-ink disabled:opacity-50'

const AddressSkeleton = () => (
  <div className='animate-pulse border border-line bg-white p-5' aria-hidden='true'>
    <div className='mb-5 flex items-center gap-3'>
      <div className='size-9 rounded-full bg-stone/60' />
      <div className='h-3 w-20 bg-stone/60' />
    </div>
    <div className='grid gap-2'>
      <div className='h-3 w-2/3 bg-stone/60' />
      <div className='h-3 w-full bg-stone/60' />
      <div className='h-3 w-1/2 bg-stone/60' />
    </div>
  </div>
)

// "new" shows the add form, an address object shows the edit form
const Addresses = () => {
  const dispatch = useDispatch()
  const { items, loading, error } = useSelector(state => state.address)
  const [editing, setEditing] = useState(null)

  // The server only ever returns the signed-in user's own addresses
  useEffect(() => {
    dispatch(getAddressesThunk())
  }, [dispatch])

  const handleDelete = address => {
    if (window.confirm(`Delete the address for ${address.fullName}?`)) {
      dispatch(deleteAddressThunk(address._id))
    }
  }

  const makeDefault = address =>
    dispatch(updateAddressThunk({ addressId: address._id, data: { isDefault: true } }))

  const isFull = items.length >= MAX_ADDRESSES
  const isFirstLoad = loading && items.length === 0

  return (
    <div>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h2 className='text-xl font-semibold tracking-[-0.02em]'>Addresses</h2>
          <p className='mt-1 text-sm text-ink-soft'>
            Where we deliver your orders. Only you can see these.
            {items.length > 0 && (
              <span className='ml-1 tabular-nums'>· {items.length} of {MAX_ADDRESSES} saved</span>
            )}
          </p>
        </div>
        {!editing && (
          <button
            type='button'
            onClick={() => setEditing('new')}
            disabled={isFull}
            title={isFull ? `You can save up to ${MAX_ADDRESSES} addresses` : undefined}
            className='inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add address
          </button>
        )}
      </div>

      {error && !editing && (
        <p role='alert' className='mt-5 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {editing && (
        <div className='mt-6'>
          <AddressForm
            address={editing === 'new' ? undefined : editing}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {!editing && isFirstLoad && (
        <div className='mt-6 grid gap-4 md:grid-cols-2' role='status' aria-label='Loading your addresses'>
          <AddressSkeleton />
          <AddressSkeleton />
        </div>
      )}

      {!editing && !loading && items.length === 0 && !error && (
        <div className='mt-6 border border-dashed border-ink/25 bg-white px-6 py-14 text-center'>
          <span className='mx-auto grid size-14 place-items-center rounded-full bg-ivory'>
            <FiMapPin aria-hidden='true' className='size-6 text-clay' />
          </span>
          <h3 className='mt-5 text-base font-semibold'>No saved addresses yet</h3>
          <p className='mx-auto mt-2 max-w-[38ch] text-sm leading-relaxed text-ink-soft'>
            Save an address once and use it for every order, so checkout takes seconds.
          </p>
          <button
            type='button'
            onClick={() => setEditing('new')}
            className='mt-6 inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add your first address
          </button>
        </div>
      )}

      {!editing && items.length > 0 && (
        <ul className='mt-6 grid gap-4 md:grid-cols-2'>
          {items.map(address => {
            const Icon = labelIcons[address.label] || FiMapPin

            return (
              <li
                key={address._id}
                className={`flex flex-col overflow-hidden border bg-white transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgba(23,22,20,0.35)] motion-reduce:hover:translate-y-0 ${
                  address.isDefault ? 'border-ink' : 'border-line'
                }`}
              >
                <div className={`flex items-center justify-between gap-3 px-5 py-3.5 ${address.isDefault ? 'bg-ink text-ivory' : 'border-b border-line bg-ivory'}`}>
                  <div className='flex items-center gap-3'>
                    <span className={`grid size-9 place-items-center rounded-full ${address.isDefault ? 'bg-ivory/10' : 'bg-white'}`}>
                      <Icon aria-hidden='true' className='size-[17px]' />
                    </span>
                    <span className='text-[11px] font-semibold uppercase tracking-[0.14em]'>
                      {address.label}
                    </span>
                  </div>
                  {address.isDefault && (
                    <span className='inline-flex items-center gap-1 bg-clay px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory'>
                      <FiCheck aria-hidden='true' className='size-3' />
                      Default
                    </span>
                  )}
                </div>

                <div className='flex-1 p-5'>
                  <AddressLines address={address} />
                </div>

                <div className='mx-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-line py-4'>
                  <button type='button' onClick={() => setEditing(address)} className={actionClass}>
                    <FiEdit2 aria-hidden='true' className='size-3.5' />
                    Edit
                  </button>
                  {!address.isDefault && (
                    <button type='button' disabled={loading} onClick={() => makeDefault(address)} className={actionClass}>
                      <FiCheck aria-hidden='true' className='size-3.5' />
                      Set as default
                    </button>
                  )}
                  <button
                    type='button'
                    disabled={loading}
                    onClick={() => handleDelete(address)}
                    className={`${actionClass} ml-auto hover:text-bad`}
                  >
                    <FiTrash2 aria-hidden='true' className='size-3.5' />
                    Delete
                  </button>
                </div>
              </li>
            )
          })}
          {!isFull && (
            <li>
              <button
                type='button'
                onClick={() => setEditing('new')}
                className='group grid h-full min-h-44 w-full place-content-center justify-items-center gap-3 border border-dashed border-ink/25 p-6 text-sm font-semibold transition-colors hover:border-clay hover:bg-white hover:text-clay'
              >
                <span className='grid size-12 place-items-center rounded-full border border-current transition-transform duration-300 group-hover:rotate-90 motion-reduce:transition-none'>
                  <FiPlus aria-hidden='true' className='size-5' />
                </span>
                Add another address
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

export default Addresses
