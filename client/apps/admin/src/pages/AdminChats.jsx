import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { FiArrowLeft, FiMessageCircle } from 'react-icons/fi'
import { getChatMessages, getChats, readChat, sendChatReply } from '@shared/api/chat.api.js'
import { addMessage } from '@shared/chat/addMessage.js'
import MessageInput from '@shared/chat/MessageInput.jsx'
import MessageList from '@shared/chat/MessageList.jsx'
import useChatSocket from '@shared/chat/useChatSocket.js'
import { formatDateTime } from '@shared/utils/format.js'

const errorText = (error, fallback) => error.response?.data?.message || fallback

// /admin/chats: visitor messages arrive here live, and replies go back at once
const AdminChats = () => {
  const adminId = useSelector(state => state.auth.user?._id || state.auth.user?.id)
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  // The open chat, readable from inside socket callbacks
  const openId = useRef(null)

  const selected = chats.find(chat => chat._id === selectedId)

  const loadChats = async () => {
    try {
      setChats((await getChats()).data.data)
      setError('')
    } catch (requestError) {
      setError(errorText(requestError, 'Unable to load chats.'))
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async chatId => {
    try {
      const response = await getChatMessages(chatId)
      // Ignore the answer if another chat was opened meanwhile
      if (openId.current !== chatId) return

      setMessages(response.data.data)
      await readChat(chatId)
      loadChats()
    } catch (requestError) {
      setError(errorText(requestError, 'Unable to load messages.'))
    }
  }

  const openChat = chatId => {
    openId.current = chatId
    setSelectedId(chatId)
    setMessages([])
    if (chatId) loadMessages(chatId)
  }

  useEffect(() => {
    loadChats()
  }, [])

  useChatSocket({
    enabled: true,
    identity: adminId,
    onConnect: () => {
      loadChats()
      if (openId.current) loadMessages(openId.current)
    },
    onMessage: ({ chat, message }) => {
      if (chat._id === openId.current) {
        setMessages(current => addMessage(current, message))

        if (message.sender === 'customer') {
          readChat(chat._id).then(loadChats).catch(() => {})
          return
        }
      }

      loadChats()
    }
  })

  const handleReply = async text => {
    const chatId = selectedId
    setError('')

    try {
      const response = await sendChatReply(chatId, text)
      if (openId.current === chatId) {
        setMessages(current => addMessage(current, response.data.data))
      }
      return true
    } catch (requestError) {
      setError(errorText(requestError, 'Reply not sent. Please try again.'))
      return false
    }
  }

  return (
    <div className='grid gap-4'>
      {error && <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>}

      <div className='grid h-[calc(100dvh-11rem)] min-h-[440px] overflow-hidden border border-line bg-white lg:grid-cols-[320px_minmax(0,1fr)]'>
        {/* On small screens: the list, or one chat */}
        <section aria-label='Chats' className={`min-h-0 flex-col border-line lg:flex lg:border-r ${selected ? 'hidden' : 'flex'}`}>
          <h2 className='border-b border-line px-4 py-3 font-display text-lg font-semibold'>Live chat</h2>

          <ul className='min-h-0 flex-1 divide-y divide-line overflow-y-auto'>
            {chats.map(chat => (
              <li key={chat._id}>
                <button
                  type='button'
                  onClick={() => openChat(chat._id)}
                  aria-current={chat._id === selectedId}
                  className={`block w-full px-4 py-3 text-left transition-colors hover:bg-ivory ${chat._id === selectedId ? 'bg-ivory' : ''}`}
                >
                  <span className='flex items-center justify-between gap-2'>
                    <span className='truncate text-sm font-semibold'>{chat.name}</span>
                    {chat.unreadForAdmin > 0 && (
                      <span className='grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1 text-[11px] font-semibold text-white'>
                        {chat.unreadForAdmin}
                      </span>
                    )}
                  </span>
                  <span className='block truncate text-sm text-ink-soft'>{chat.lastMessage}</span>
                  <span className='block text-[11px] text-ink-soft'>{formatDateTime(chat.lastMessageAt)}</span>
                </button>
              </li>
            ))}
          </ul>

          {chats.length === 0 && (
            <p className='px-4 py-8 text-center text-sm text-ink-soft'>
              {loading ? 'Loading chats…' : 'No messages yet. New ones appear here at once.'}
            </p>
          )}
        </section>

        <section aria-label='Conversation' className={`min-h-0 flex-col lg:flex ${selected ? 'flex' : 'hidden'}`}>
          {selected ? (
            <>
              <header className='flex items-center gap-3 border-b border-line px-4 py-3'>
                <button type='button' onClick={() => openChat(null)} aria-label='Back to chats' className='grid size-9 place-items-center lg:hidden'>
                  <FiArrowLeft aria-hidden='true' className='size-5' />
                </button>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-semibold'>{selected.name}</p>
                  <p className='truncate text-xs text-ink-soft'>{selected.user?.email || 'Visitor who is not signed in'}</p>
                </div>
              </header>
              <MessageList messages={messages} me='admin' />
              <MessageInput key={selectedId} onSend={handleReply} placeholder='Type your reply…' />
            </>
          ) : (
            <div className='m-auto px-6 text-center text-sm text-ink-soft'>
              <FiMessageCircle aria-hidden='true' className='mx-auto mb-2 size-8' />
              Choose a chat to read and reply.
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default AdminChats
