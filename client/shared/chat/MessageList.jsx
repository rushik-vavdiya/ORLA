import { useEffect, useRef } from 'react'

const formatTime = date =>
  new Date(date).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

// Chat bubbles. "me" is the side that is reading: 'customer' or 'admin'.
// children are shown above the messages (a greeting, for example).
const MessageList = ({ messages, me, children }) => {
  const listRef = useRef(null)

  // Scroll to the newest message
  useEffect(() => {
    const list = listRef.current
    list.scrollTop = list.scrollHeight
  }, [messages.length])

  return (
    <div ref={listRef} role='log' aria-live='polite' className='min-h-0 flex-1 space-y-3 overflow-y-auto bg-ivory/60 p-4'>
      {children}

      {messages.map(message => {
        const mine = message.sender === me

        return (
          <div key={message._id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-6 ${
                mine ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
              }`}
            >
              {message.text}
            </p>
            <span className='mt-1 text-[11px] text-ink-soft'>{formatTime(message.createdAt)}</span>
          </div>
        )
      })}
    </div>
  )
}

export default MessageList
