import { useEffect, useRef } from 'react'
import { FiTruck } from 'react-icons/fi'

const buttonClass = 'min-h-11 px-5 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-60'

// Popup shown after the rider scans a parcel they accepted
const ShippedConfirm = ({ order, saving, error, onYes, onClose }) => {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby='shipped-title'
      onClose={onClose}
      className='m-auto w-[min(420px,calc(100vw-2rem))] border-0 bg-white p-6 text-center text-ink shadow-2xl backdrop:bg-ink/60'
    >
      <FiTruck aria-hidden='true' className='mx-auto size-9 text-clay' />
      <h2 id='shipped-title' className='mt-3 font-display text-lg font-semibold'>Mark this order as Shipped?</h2>
      <p className='mt-1 break-all text-sm text-ink-soft'>{order.orderNumber}</p>
      <p className='mt-3 text-sm'>Confirm only when you have the parcel. The customer will see it.</p>
      {error && <p role='alert' className='mt-3 text-sm text-bad'>{error}</p>}
      <div className='mt-5 flex justify-center gap-2'>
        <button type='button' disabled={saving} onClick={onYes} className={`${buttonClass} bg-ink text-ivory hover:bg-clay`}>
          {saving ? 'Saving…' : 'Yes, shipped'}
        </button>
        <button type='button' disabled={saving} onClick={onClose} className={`${buttonClass} border border-line hover:border-ink`}>
          Not yet
        </button>
      </div>
    </dialog>
  )
}

export default ShippedConfirm
