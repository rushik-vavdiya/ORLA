import { useState } from 'react'

const REASONS = [
  'Item is out of stock',
  'Item is damaged or faulty',
  'The price was wrong',
  'We cannot deliver to this address',
  'The customer asked us to cancel'
]

const OTHER = 'other'

const fieldClass =
  'w-full border border-line bg-white px-3 py-2.5 text-sm outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/15'

// Asks why the order is being cancelled: a ready reason, or the store's own words
const CancelOrderForm = ({ paid, saving, error, onCancel, onClose }) => {
  const [choice, setChoice] = useState('')
  const [custom, setCustom] = useState('')
  const reason = (choice === OTHER ? custom : choice).trim()

  const handleSubmit = event => {
    event.preventDefault()
    if (reason.length >= 3) onCancel(reason)
  }

  return (
    <form onSubmit={handleSubmit} className='grid gap-4 p-6'>
      <div>
        <h3 className='font-display text-base font-semibold text-bad'>Cancel your items</h3>
        <p className='mt-1 text-sm text-ink-soft'>
          The stock goes back to your shop and the customer can read the reason. This cannot be undone.
          {paid && ' This order is already paid, so the money must be refunded separately.'}
        </p>
      </div>

      <label className='grid gap-1.5 text-sm font-medium'>
        Reason
        <select value={choice} onChange={event => setChoice(event.target.value)} required className={fieldClass}>
          <option value='' disabled>Choose a reason</option>
          {REASONS.map(item => <option key={item} value={item}>{item}</option>)}
          <option value={OTHER}>Other (write your own)</option>
        </select>
      </label>

      {choice === OTHER && (
        <label className='grid gap-1.5 text-sm font-medium'>
          Your reason
          <textarea
            value={custom}
            onChange={event => setCustom(event.target.value)}
            required
            minLength={3}
            maxLength={300}
            rows={3}
            placeholder='Tell the customer why'
            className={`${fieldClass} resize-y`}
          />
          <span className='text-xs font-normal text-ink-soft'>{custom.length}/300</span>
        </label>
      )}

      {error && <p role='alert' className='border border-bad/30 bg-bad/5 px-3 py-2 text-sm text-bad'>{error}</p>}

      <div className='flex flex-wrap justify-end gap-2'>
        <button
          type='submit'
          disabled={saving || reason.length < 3}
          className='min-h-11 bg-bad px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-50'
        >
          {saving ? 'Cancelling…' : 'Cancel items'}
        </button>
        <button type='button' onClick={onClose} disabled={saving} className='min-h-11 border border-line bg-white px-5 text-xs font-semibold uppercase tracking-[0.12em] hover:border-ink'>
          Keep order
        </button>
      </div>
    </form>
  )
}

export default CancelOrderForm
