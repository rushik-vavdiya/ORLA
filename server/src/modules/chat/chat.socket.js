// Socket.IO: pushes new messages to the visitor and to the admins at once.
// Messages are sent with normal API requests; the socket only delivers them.
import { Server } from 'socket.io'
import { env } from '../../config/env.js'
import { verifyAccessToken } from '../../middlewares/auth.middleware.js'
import { guestIdSchema } from './chat.validation.js'

const ADMIN_ROOM = 'chat:admins'

let io = null

// A "room" is a named group of connections. Each visitor has their own room.
const roomOf = owner => (owner.user ? `chat:user:${owner.user}` : `chat:guest:${owner.guestId}`)

// Runs before a connection is accepted: who is this?
const checkVisitor = async (socket, next) => {
  try {
    const { token, guestId } = socket.handshake.auth

    if (token) {
      const { userId, role, expiresAt } = await verifyAccessToken(token)

      socket.data.room = role === 'admin' ? ADMIN_ROOM : roomOf({ user: userId })
      socket.data.expiresAt = expiresAt
    } else {
      socket.data.room = roomOf({ guestId: guestIdSchema.parse(guestId) })
    }

    next()
  } catch {
    next(new Error('Unauthorized'))
  }
}

export const initChatSocket = server => {
  io = new Server(server, {
    cors: { origin: new URL(env.FRONTEND_URL).origin, credentials: true },
    maxHttpBufferSize: 10000 // visitors never need to send anything big
  })

  io.use(checkVisitor)

  io.on('connection', socket => {
    socket.join(socket.data.room)

    // Close the connection when the login token runs out.
    // The browser reconnects with its new token.
    if (socket.data.expiresAt) {
      const timer = setTimeout(() => socket.disconnect(true), socket.data.expiresAt - Date.now())
      socket.on('disconnect', () => clearTimeout(timer))
    }
  })
}

// A new message goes to its visitor and to every admin
export const emitMessage = ({ chat, message }) => {
  const owner = chat.user ? { user: chat.user } : { guestId: chat.guestId }

  io?.to([roomOf(owner), ADMIN_ROOM]).emit('chat:message', { chat, message })
}

// Tells the admins to refresh their unread counts
export const emitRead = chatId => {
  io?.to(ADMIN_ROOM).emit('chat:read', { chatId })
}
