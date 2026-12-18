import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiBriefcase, FiCheck, FiEdit2, FiHome, FiMapPin, FiPhone, FiPlus, FiTrash2 } from 'react-icons/fi'
import {
  deleteAddressThunk,
  getAddressesThunk,
  updateAddressThunk
} from '@shared/redux/thunks/address.thunk.js'
import AddressForm from '../../components/account/AddressForm.jsx'

const MAX_ADDRESSES = 10

const labelIcons = { home: FiHome, work: FiBriefcase, other: FiMapPin }

const actionClass =
  'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-ivory hover:text-ink disabled:opacity-50'

const AddButton = ({ onClick, disabled, title, children }) => (
  <button
    type='button'
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={'inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'}
  >
    <FiPlus aria-hidden='true' className='size-4' />
    {children}
  </button>
)

const AddressSkeleton = () => (
  <div className='animate-pulse rounded-2xl border border-line bg-white p-5' aria-hidden='true'>
    <div className='mb-5 flex items-center gap-3'>
      <div className='size-10 rounded-full bg-stone/60' />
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
  const [deletingId, setDeletingId] = useState(null)

  // The server only ever returns the signed-in user's own addresses
  useEffect(() => {
    dispatch(getAddressesThunk())
  }, [dispatch])

  const confirmDelete = async address => {
    await dispatch(deleteAddressThunk(address._id))
    setDeletingId(null)
  }

  const makeDefault = address =>
    dispatch(updateAddressThunk({ addressId: address._id, data: { isDefault: true } }))

  const isFull = items.length >= MAX_ADDRESSES
  const isFirstLoad = loading && items.length === 0
  const fullTitle = isFull ? `You can save up to ${MAX_ADDRESSES} addresses` : undefined

  return (
    <div className='grid gap-6'>
      <header className='pb-1'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>Delivery addresses</h2>
            <p className='mt-2 text-sm text-ink-soft'>
              Where we deliver your orders. Only you can see these.
              {items.length > 0 && <span className='ml-1 tabular-nums'>· {items.length} of {MAX_ADDRESSES} saved</span>}
            </p>
          </div>
          {!editing && (
            <AddButton onClick={() => setEditing('new')} disabled={isFull} title={fullTitle}>
              Add address
            </AddButton>
          )}
        </div>
      </header>

      {error && !editing && (
        <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {editing && (
        <AddressForm
          address={editing === 'new' ? undefined : editing}
          onDone={() => setEditing(null)}
          onCancel={() => setEditing(null)}
        />
      )}

      {!editing && isFirstLoad && (
        <div className='grid gap-4 md:grid-cols-2' role='status' aria-label='Loading your addresses'>
          <AddressSkeleton />
          <AddressSkeleton />
        </div>
      )}

      {!editing && !loading && items.length === 0 && !error && (
        <div className='rounded-2xl border border-dashed border-ink/25 bg-white px-6 py-14 text-center'>
          <span className='mx-auto grid size-14 place-items-center rounded-full bg-ivory'>
            <FiMapPin aria-hidden='true' className='size-6 text-clay' />
          </span>
          <h3 className='mt-5 text-base font-semibold'>No saved addresses yet</h3>
          <p className='mx-auto mt-2 max-w-[38ch] text-sm leading-relaxed text-ink-soft'>
            Add your first address so we know where to deliver your orders.
          </p>
          <div className='mt-6 flex justify-center'>
            <AddButton onClick={() => setEditing('new')}>Add your first address</AddButton>
          </div>
        </div>
      )}

      {!editing && items.length > 0 && (
        <ul className='grid gap-4 md:grid-cols-2'>
          {items.map(address => {
            const Icon = labelIcons[address.label] || FiMapPin
            const confirming = deletingId === address._id

            return (
              <li
                key={address._id}
                className={`flex flex-col rounded-2xl border bg-white p-5 transition-colors ${
                  address.isDefault ? 'border-ink ring-1 ring-ink' : 'border-line'
                }`}
              >
                <div className='flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-3'>
                    <span className={`grid size-10 place-items-center rounded-full ${address.isDefault ? 'bg-ink text-ivory' : 'bg-ivory'}`}>
                      <Icon aria-hidden='true' className='size-[18px]' />
                    </span>
                    <span className='text-[11px] font-semibold uppercase tracking-[0.14em]'>{address.label}</span>
                  </div>
                  {address.isDefault && (
                    <span className='inline-flex items-center gap-1 rounded-full bg-ok/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ok'>
                      <FiCheck aria-hidden='true' className='size-3' />
                      Default
                    </span>
                  )}
                </div>

                <address className='mt-5 flex-1 text-sm not-italic leading-6'>
                  <strong className='text-base font-semibold'>{address.fullName}</strong>
                  <span className='mt-1 block text-ink-soft'>
                    {address.addressLine1}
                    {address.addressLine2 && <>, {address.addressLine2}</>}
                    <br />
                    {address.city}, {address.state} {address.postalCode}
                    <br />
                    {address.country}
                  </span>
                  <span className='mt-3 inline-flex items-center gap-2 text-xs text-ink-soft'>
                    <FiPhone aria-hidden='true' className='size-3.5' />
                    {address.phone}
                  </span>
                </address>

                <div className='-mx-2 mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3'>
                  {confirming ? (
                    <>
                      <span className='px-2 text-xs text-ink-soft'>Delete this address?</span>
                      <button
                        type='button'
                        disabled={loading}
                        onClick={() => confirmDelete(address)}
                        className='ml-auto bg-bad px-3 py-2 text-xs font-semibold text-white disabled:opacity-60'
                      >
                        Yes, delete
                      </button>
                      <button type='button' onClick={() => setDeletingId(null)} className={actionClass}>
                        Keep
                      </button>
                    </>
                  ) : (
                    <>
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
                        onClick={() => setDeletingId(address._id)}
                        className={`${actionClass} ml-auto hover:!bg-bad/10 hover:!text-bad`}
                      >
                        <FiTrash2 aria-hidden='true' className='size-3.5' />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
          {!isFull && (
            <li>
              <button
                type='button'
                onClick={() => setEditing('new')}
                className='group grid h-full min-h-48 w-full place-content-center justify-items-center gap-3 rounded-2xl border border-dashed border-ink/25 p-6 text-sm font-semibold transition-colors hover:border-clay hover:bg-white hover:text-clay'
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
