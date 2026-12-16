import { useEffect, useRef, useState } from 'react'

const MODES = [
  { value: 'one', label: 'One email address' },
  { value: 'selected', label: 'Selected subscribers' },
  { value: 'all', label: 'All subscribers' }
]

const inputClass = 'w-full border border-line bg-ivory px-3 py-2.5 text-sm outline-none focus:border-clay'
const buttonClass = 'min-h-11 border px-5 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-40'

// Popup to choose who gets the email.
// onSend(emails) gets a list of addresses, or nothing for all subscribers.
const SendEmailDialog = ({ template, subscribers, onSend, onClose }) => {
  const dialogRef = useRef(null)
  const [mode, setMode] = useState('one')
  const [email, setEmail] = useState('')
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')

  // The browser's own popup handles Escape and keyboard focus
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const shown = subscribers.filter(item => item.includes(search.trim().toLowerCase()))
  const count = { one: email.trim() ? 1 : 0, selected: selected.length, all: subscribers.length }[mode]

  const toggle = item => {
    setSelected(current => (current.includes(item) ? current.filter(other => other !== item) : [...current, item]))
  }

  const handleSubmit = event => {
    event.preventDefault()

    if (mode === 'one') onSend([email.trim()])
    else if (mode === 'selected') onSend(selected)
    else onSend()
  }

  return (
    <dialog ref={dialogRef} onClose={onClose} aria-labelledby='send-title' className='m-auto w-[calc(100%-32px)] max-w-lg bg-white p-6 text-ink shadow-2xl backdrop:bg-ink/55'>
      <form onSubmit={handleSubmit} className='grid gap-4'>
        <div>
          <h2 id='send-title' className='font-display text-xl font-semibold'>Send "{template.name}"</h2>
          <p className='mt-1 text-sm text-ink-soft'>Who should get this email?</p>
        </div>

        <div className='flex flex-wrap gap-x-5 gap-y-2'>
          {MODES.map(item => (
            <label key={item.value} className='flex items-center gap-2 text-sm'>
              <input type='radio' name='mode' checked={mode === item.value} onChange={() => setMode(item.value)} className='accent-clay' />
              {item.label}
            </label>
          ))}
        </div>

        {mode === 'one' && (
          <input type='email' required value={email} onChange={event => setEmail(event.target.value)} aria-label='Email address' placeholder='name@example.com' className={inputClass} />
        )}

        {mode === 'selected' && (
          <div className='grid gap-2'>
            <input type='search' value={search} onChange={event => setSearch(event.target.value)} aria-label='Search subscribers' placeholder='Search subscribers' className={inputClass} />
            <ul className='max-h-56 overflow-y-auto border border-line'>
              {shown.map(item => (
                <li key={item}>
                  <label className='flex items-center gap-3 px-3 py-2 text-sm hover:bg-ivory'>
                    <input type='checkbox' checked={selected.includes(item)} onChange={() => toggle(item)} className='size-4 accent-clay' />
                    <span className='break-all'>{item}</span>
                  </label>
                </li>
              ))}
              {shown.length === 0 && <li className='px-3 py-4 text-center text-sm text-ink-soft'>No subscribers found</li>}
            </ul>
            <p className='text-xs text-ink-soft'>{selected.length} selected</p>
          </div>
        )}

        {mode === 'all' && (
          <p className='text-sm'>The email goes to all {subscribers.length} subscribers. It cannot be called back.</p>
        )}

        <div className='flex justify-end gap-3 border-t border-line pt-4'>
          <button type='button' onClick={onClose} className={`${buttonClass} border-line`}>Cancel</button>
          <button type='submit' disabled={count === 0} className={`${buttonClass} border-ink bg-ink text-ivory`}>
            Send to {count}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default SendEmailDialog
