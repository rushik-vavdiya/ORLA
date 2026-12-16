import { useState } from 'react'
import { FiSend } from 'react-icons/fi'

// Type a message and press Enter (Shift + Enter makes a new line).
// onSend returns true when the message was sent.
const MessageInput = ({ onSend, placeholder = 'Type your message…' }) => {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)

  const send = async event => {
    event?.preventDefault()
    const value = text.trim()
    if (!value || sending) return

    setSending(true)
    const sent = await onSend(value)
    setSending(false)

    // Keep the text if sending failed, so it can be tried again
    if (sent) setText('')
  }

  const handleKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event)
  }

  return (
    <form onSubmit={send} className='flex items-end gap-2 border-t border-line bg-white p-3'>
      <textarea
        value={text}
        onChange={event => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        maxLength={1000}
        aria-label='Message'
        placeholder={placeholder}
        className='max-h-32 min-h-11 flex-1 resize-none border border-line px-3 py-2.5 text-sm outline-none focus:border-clay focus:ring-1 focus:ring-clay'
      />
      <button
        type='submit'
        disabled={!text.trim() || sending}
        aria-label='Send message'
        className='grid size-11 shrink-0 place-items-center bg-ink text-white transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40'
      >
        <FiSend aria-hidden='true' className='size-[18px]' />
      </button>
    </form>
  )
}

export default MessageInput
