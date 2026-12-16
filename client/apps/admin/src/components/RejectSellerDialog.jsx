import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Ready-made reasons; picking one fills the box, and the text can still be edited
const PRESETS = [
  { label: 'Incomplete details', text: 'Some store details are missing or incomplete. Please give your full business address and describe your store.' },
  { label: 'Unclear products', text: 'Your description does not say clearly what you plan to sell. Please tell us about your products.' },
  { label: 'Address problem', text: 'We could not verify the business address you gave. Please check it and correct it.' },
  { label: 'Store name', text: 'This store name cannot be used. It may be misleading or too close to another brand.' }
]

const MIN_LENGTH = 10
const MAX_LENGTH = 500

// Popup that asks the admin why the application is rejected.
// onSubmit(reason) is called with the trimmed text.
const RejectSellerDialog = ({ storeName, onSubmit, onClose }) => {
  const [reason, setReason] = useState('')
  const dialogRef = useRef(null)
  const textRef = useRef(null)
  const isValid = reason.trim().length >= MIN_LENGTH

  // Focus the text box and lock page scroll while open
  useEffect(() => {
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    textRef.current?.focus()
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [])

  // Escape closes, Tab stays inside the popup
  const handleKeyDown = event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }

    if (event.key !== 'Tab') return

    const items = dialogRef.current.querySelectorAll('button:not(:disabled), textarea')
    const first = items[0]
    const last = items[items.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const handleSubmit = event => {
    event.preventDefault()
    if (isValid) onSubmit(reason.trim())
  }

  return createPortal(
    <div
      className='fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-ink/55 p-4'
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={handleKeyDown}
    >
      <form
        ref={dialogRef}
        onSubmit={handleSubmit}
        role='dialog'
        aria-modal='true'
        aria-labelledby='reject-title'
        className='w-full max-w-lg bg-white p-6 text-left shadow-2xl'
      >
        <h2 id='reject-title' className='font-display text-xl font-semibold tracking-[-0.02em]'>
          Reject {storeName}?
        </h2>
        <p className='mt-2 text-sm leading-relaxed text-ink-soft'>
          What is your reason? The applicant will see it on their application page.
        </p>

        <div className='mt-4 flex flex-wrap gap-2'>
          {PRESETS.map(preset => (
            <button
              key={preset.label}
              type='button'
              onClick={() => setReason(preset.text)}
              aria-pressed={reason === preset.text}
              className='border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ivory'
            >
              {preset.label}
            </button>
          ))}
        </div>

        <label htmlFor='reject-reason' className='mt-4 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
          Reason
        </label>
        <textarea
          ref={textRef}
          id='reject-reason'
          value={reason}
          onChange={event => setReason(event.target.value)}
          rows={4}
          maxLength={MAX_LENGTH}
          required
          aria-describedby='reject-hint'
          placeholder='Explain what was wrong and what they should change'
          className='mt-2 w-full border border-line bg-ivory px-3 py-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
        />
        <p id='reject-hint' className='mt-1 flex justify-between gap-3 text-xs text-ink-soft'>
          <span>At least {MIN_LENGTH} characters</span>
          <span className='tabular-nums'>{reason.length} / {MAX_LENGTH}</span>
        </p>

        <div className='mt-6 flex flex-wrap justify-end gap-3'>
          <button
            type='button'
            onClick={onClose}
            className='inline-flex min-h-11 items-center border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
          >
            Cancel
          </button>
          <button
            type='submit'
            disabled={!isValid}
            className='inline-flex min-h-11 items-center bg-bad px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40'
          >
            Reject application
          </button>
        </div>
      </form>
    </div>,
    document.body
  )
}

export default RejectSellerDialog
