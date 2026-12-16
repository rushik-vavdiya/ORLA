import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { FiMessageCircle, FiX } from 'react-icons/fi'
import { getMyChat, readMyChat, sendMyMessage } from '@shared/api/chat.api.js'
import { addMessage } from '@shared/chat/addMessage.js'
import MessageInput from '@shared/chat/MessageInput.jsx'
import MessageList from '@shared/chat/MessageList.jsx'
import useChatSocket from '@shared/chat/useChatSocket.js'

// The chat of one visitor. It starts fresh when someone signs in or out.
const Chat = ({ identity }) => {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [unread, setUnread] = useState(0)
  const [started, setStarted] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const { chat, messages: list } = (await getMyChat()).data.data
      setMessages(list)
      setUnread(chat?.unreadForCustomer || 0)
      if (chat) setStarted(true)
      setError('')
    } catch {
      setError('Chat is not available right now.')
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Connect only for people who opened the chat or already have one
  useChatSocket({
    enabled: open || started,
    identity,
    onConnect: load,
    onMessage: ({ message }) => {
      setMessages(current => addMessage(current, message))
      if (message.sender === 'admin') setUnread(count => count + 1)
    }
  })

  // While the window is open, everything counts as read
  useEffect(() => {
    if (!open || unread === 0) return

    setUnread(0)
    readMyChat().catch(() => {})
  }, [open, unread])

  const handleSend = async text => {
    setError('')

    try {
      const response = await sendMyMessage(text)
      setMessages(current => addMessage(current, response.data.data))
      setStarted(true)
      return true
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Message not sent. Please try again.')
      return false
    }
  }

  return (
    <div className='fixed bottom-4 right-4 z-[130] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6'>
      {open && (
        <section
          role='dialog'
          aria-label='Chat with us'
          className='flex h-[min(520px,calc(100dvh-7rem))] w-[min(370px,calc(100vw-2rem))] flex-col border border-line bg-white shadow-[0_18px_48px_-12px_rgba(23,22,20,0.35)]'
        >
          <header className='flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white'>
            <div>
              <p className='text-sm font-semibold'>ORLA support</p>
              <p className='text-xs text-white/70'>We reply here, live</p>
            </div>
            <button
              type='button'
              onClick={() => setOpen(false)}
              aria-label='Close chat'
              className='grid size-9 place-items-center transition-colors hover:bg-white/10'
            >
              <FiX aria-hidden='true' className='size-5' />
            </button>
          </header>

          <MessageList messages={messages} me='customer'>
            <p className='max-w-[85%] border border-line bg-white px-3.5 py-2.5 text-sm leading-6'>
              Hi! Ask us anything about your order or our products. Our team will answer you here.
            </p>
          </MessageList>

          {error && <p role='alert' className='border-t border-bad/20 bg-bad/5 px-4 py-2 text-sm text-bad'>{error}</p>}

          <MessageInput onSend={handleSend} />
        </section>
      )}

      <button
        type='button'
        onClick={() => setOpen(current => !current)}
        aria-label={unread ? `Chat with us, ${unread} new ${unread === 1 ? 'message' : 'messages'}` : 'Chat with us'}
        aria-expanded={open}
        className='relative grid size-14 place-items-center rounded-full bg-ink text-white shadow-[0_10px_26px_-8px_rgba(23,22,20,0.6)] transition-colors hover:bg-clay'
      >
        {open ? <FiX aria-hidden='true' className='size-6' /> : <FiMessageCircle aria-hidden='true' className='size-6' />}
        {!open && unread > 0 && (
          <span className='absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1 text-[11px] font-semibold ring-2 ring-white'>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
    </div>
  )
}

const ChatWidget = () => {
  const { initialized, user } = useSelector(state => state.auth)

  // Admins answer chats in the admin panel instead
  if (!initialized || user?.role === 'admin') return null

  const identity = user ? user._id || user.id : 'guest'

  return <Chat key={identity} identity={identity} />
}

export default ChatWidget
