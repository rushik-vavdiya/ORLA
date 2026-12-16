import { useEffect, useRef, useState } from 'react'
import { replyToContactMessage } from '@shared/api/contact.api.js'

const inputClass = 'w-full border border-line bg-ivory px-3 py-2.5 text-sm outline-none focus:border-clay'
const buttonClass = 'min-h-11 border px-5 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-40'

// Popup to write an email back to the person who sent a contact message
const ReplyDialog = ({ contact, onSent, onClose }) => {
  const dialogRef = useRef(null)
  const [subject, setSubject] = useState(`Re: ${contact.about}`)
  const [message, setMessage] = useState(`Hi ${contact.name},\n\n`)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  // The browser's own popup handles Escape and keyboard focus
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const handleSubmit = async event => {
    event.preventDefault()
    setSending(true)
    setError('')

    try {
      const response = await replyToContactMessage(contact._id, { subject, message })
      onSent(response.data.data, response.data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send the reply.')
      setSending(false)
    }
  }

  return (
    <dialog ref={dialogRef} onClose={onClose} aria-labelledby='reply-title' className='m-auto w-[calc(100%-32px)] max-w-xl bg-white p-6 text-ink shadow-2xl backdrop:bg-ink/55'>
      <form onSubmit={handleSubmit} className='grid gap-4'>
        <div>
          <h2 id='reply-title' className='font-display text-xl font-semibold'>Reply to {contact.name}</h2>
          <p className='mt-1 break-all text-sm text-ink-soft'>To: {contact.email}</p>
        </div>

        <p className='max-h-28 overflow-y-auto whitespace-pre-wrap border-l-2 border-clay bg-ivory px-3 py-2 text-sm text-ink-soft'>
          {contact.message}
        </p>

        <label className='grid gap-1.5 text-sm font-medium'>
          Subject
          <input value={subject} onChange={event => setSubject(event.target.value)} required maxLength={150} className={inputClass} />
        </label>
        <label className='grid gap-1.5 text-sm font-medium'>
          Your reply
          <textarea value={message} onChange={event => setMessage(event.target.value)} required maxLength={5000} rows={7} className={`${inputClass} resize-y`} />
        </label>

        {error && <p role='alert' className='border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad'>{error}</p>}

        <div className='flex justify-end gap-3 border-t border-line pt-4'>
          <button type='button' onClick={onClose} className={`${buttonClass} border-line`}>Cancel</button>
          <button type='submit' disabled={sending || !subject.trim() || !message.trim()} className={`${buttonClass} border-ink bg-ink text-ivory`}>
            {sending ? 'Sending…' : 'Send reply'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default ReplyDialog
