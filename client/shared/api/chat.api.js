import { Api, getAccessToken } from './client.js'

const GUEST_KEY = 'orla.chatGuest'

// A random id that lets a visitor who is not signed in keep their chat
export const getGuestId = () => {
  let guestId = localStorage.getItem(GUEST_KEY)

  if (!guestId) {
    guestId = crypto.randomUUID()
    localStorage.setItem(GUEST_KEY, guestId)
  }

  return guestId
}

// Signed-in visitors are known by their token, guests by their id
const visitorConfig = () =>
  getAccessToken() ? {} : { headers: { 'X-Chat-Guest': getGuestId() } }

// Website visitor
export const getMyChat = () => Api.get('/chat/me', visitorConfig())

export const sendMyMessage = text => Api.post('/chat/me/messages', { text }, visitorConfig())

export const readMyChat = () => Api.patch('/chat/me/read', {}, visitorConfig())

// Admin
export const getChats = () => Api.get('/chat/admin')

export const getChatMessages = chatId => Api.get(`/chat/admin/${chatId}/messages`)

export const sendChatReply = (chatId, text) => Api.post(`/chat/admin/${chatId}/messages`, { text })

export const readChat = chatId => Api.patch(`/chat/admin/${chatId}/read`)
