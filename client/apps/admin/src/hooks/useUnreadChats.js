import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { getChats } from '@shared/api/chat.api.js'
import useChatSocket from '@shared/chat/useChatSocket.js'

// How many visitor messages are waiting, kept up to date live
const useUnreadChats = () => {
  const adminId = useSelector(state => state.auth.user?._id || state.auth.user?.id)
  const [unread, setUnread] = useState(0)

  const load = async () => {
    try {
      const chats = (await getChats()).data.data
      setUnread(chats.reduce((total, chat) => total + chat.unreadForAdmin, 0))
    } catch {
      // The badge simply keeps its last number
    }
  }

  useEffect(() => {
    load()
  }, [])

  useChatSocket({ enabled: true, identity: adminId, onConnect: load, onMessage: load, onRead: load })

  return unread
}

export default useUnreadChats
