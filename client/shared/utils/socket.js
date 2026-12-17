import { getAccessToken } from '../api/client.js'

// Socket.IO is loaded only after login (or when a live page asks for it).
// Guests never download the socket.io-client chunk.

const apiUrl = import.meta.env.VITE_API_URL || ''
const serverUrl = apiUrl.startsWith('http') ? new URL(apiUrl).origin : window.location.origin

let socketInstance = null
let socketLoading = null
let retryTimer = null

// Creates (or returns) the shared socket. Loads socket.io-client on first call.
export const getSocket = () => {
  if (socketInstance) return Promise.resolve(socketInstance)
  if (socketLoading) return socketLoading

  socketLoading = import('socket.io-client').then(({ io }) => {
    socketInstance = io(serverUrl, {
      autoConnect: false,
      // The login token is read again on every (re)connect, so an old token is never used
      auth: sendToken => sendToken({ token: getAccessToken() })
    })

    socketInstance.on('connect_error', () => {
      clearTimeout(retryTimer)
      retryTimer = setTimeout(() => {
        if (getAccessToken() && !socketInstance.connected) socketInstance.connect()
      }, 5000)
    })

    return socketInstance
  })

  return socketLoading
}

// Connects when someone signs in and disconnects when they sign out
export const keepSocketInStepWithLogin = store => {
  let currentUserId = null

  const syncConnection = async userId => {
    if (!userId) {
      if (socketInstance?.connected) socketInstance.disconnect()
      return
    }

    const socket = await getSocket()
    // A different person needs a new connection, so the server puts them in the right rooms
    socket.disconnect()
    socket.connect()
  }

  store.subscribe(() => {
    const user = store.getState().auth.user
    const userId = user ? user.id || user._id : null

    if (userId === currentUserId) return
    currentUserId = userId
    syncConnection(userId)
  })

  // Already signed in when the page opens
  const user = store.getState().auth.user
  if (user) {
    currentUserId = user.id || user._id
    syncConnection(currentUserId)
  }
}
