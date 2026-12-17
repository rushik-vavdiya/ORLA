import { useEffect, useRef } from 'react'
import { getAccessToken } from '../api/client.js'
import { getSocket } from '../utils/socket.js'

// Runs `reload` whenever the server says something changed (an order moved on,
// a delivery job opened or was taken). Use it on any page that shows live data:
//
//   useLive(() => dispatch(getMyOrdersThunk({ page, limit })))
//
export const useLive = reload => {
  // Always call the newest version of `reload`, without reconnecting each render
  const latestReload = useRef(reload)

  useEffect(() => {
    latestReload.current = reload
  })

  useEffect(() => {
    let timer = null
    let socket = null
    let cancelled = false

    // Several messages can arrive together, so wait a moment and reload once
    const onUpdate = () => {
      clearTimeout(timer)
      timer = setTimeout(() => latestReload.current(), 400)
    }

    getSocket().then(liveSocket => {
      if (cancelled) return
      socket = liveSocket
      socket.on('live:update', onUpdate)
      // After a lost connection, load again so nothing that happened meanwhile is missed
      socket.io.on('reconnect', onUpdate)

      // Socket starts with autoConnect: false — connect if signed in and idle
      if (getAccessToken() && !liveSocket.connected) {
        liveSocket.connect()
      }
    })

    return () => {
      cancelled = true
      clearTimeout(timer)
      if (!socket) return
      socket.off('live:update', onUpdate)
      socket.io.off('reconnect', onUpdate)
    }
  }, [])
}
