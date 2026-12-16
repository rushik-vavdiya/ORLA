import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { getGuestId } from '../api/chat.api.js'
import { getAccessToken, refreshAccessToken } from '../api/client.js'

// The socket lives on the same server as the API
const SOCKET_URL = new URL(import.meta.env.VITE_API_URL || '/api/v1', window.location.origin).origin

// Keeps a live connection while "enabled" is true.
// identity: changes when someone signs in or out, so we reconnect as them.
// onConnect runs after every (re)connect: load again to catch missed messages.
const useChatSocket = ({ enabled, identity, onConnect, onMessage, onRead }) => {
  // Always call the newest functions, without reconnecting
  const handlers = useRef({})

  useEffect(() => {
    handlers.current = { onConnect, onMessage, onRead }
  })

  useEffect(() => {
    if (!enabled) return undefined

    const socket = io(SOCKET_URL, {
      // Read again on every connect, so a renewed token is used
      auth: send => {
        const token = getAccessToken()
        send(token ? { token } : { guestId: getGuestId() })
      }
    })

    let timer

    // The server closed or refused the connection (usually an old token):
    // get a new token and try again
    const retry = () => {
      clearTimeout(timer)
      timer = setTimeout(async () => {
        if (getAccessToken()) await refreshAccessToken().catch(() => {})
        socket.connect()
      }, 3000)
    }

    socket.on('connect', () => handlers.current.onConnect?.())
    socket.on('chat:message', data => handlers.current.onMessage?.(data))
    socket.on('chat:read', data => handlers.current.onRead?.(data))
    socket.on('connect_error', () => {
      // Network problems are retried by Socket.IO itself
      if (!socket.active) retry()
    })
    socket.on('disconnect', reason => {
      if (reason === 'io server disconnect') retry()
    })

    return () => {
      clearTimeout(timer)
      socket.disconnect()
    }
  }, [enabled, identity])
}

export default useChatSocket
