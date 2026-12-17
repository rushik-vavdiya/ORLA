import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import { env } from './env.js'
import User from '../modules/user/user.model.js'
import DeliveryPartner from '../modules/delivery/delivery.model.js'

// The live connection. It is created once, when the server starts.
let io = null

// "  Mumbai " -> "mumbai" (the same way the delivery jobs write their place names)
const cleanPlace = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')

// The room of all delivery partners who cover one city + state + country
export const areaRoom = (city, state, country) => {
  return `area:${cleanPlace(city)}|${cleanPlace(state)}|${cleanPlace(country)}`
}

// Tells everyone in a room that something changed. The pages then reload their data.
export const sendLive = (room, data) => {
  if (io) io.to(room).emit('live:update', data)
}

// Checks the login token that the browser sends and returns the user
const getUserFromToken = async token => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
    issuer: 'markethub-api',
    audience: 'markethub-client'
  })

  const user = await User.findById(decoded.sub).select('role status')

  if (!user || user.status !== 'active') {
    throw new Error('Account is unavailable')
  }

  return user
}

// Same place fields used when matching jobs (city + state + country)
const partnerArea = partner => ({
  city: partner.city,
  state: partner.address?.state || partner.state,
  country: partner.address?.country || partner.country
})

// Puts a connected person in the rooms that match their role
const joinRooms = async (socket, user) => {
  // Everyone gets their own room (customer, seller and delivery partner)
  socket.join(`user:${user._id}`)

  if (user.role === 'admin') {
    socket.join('admins')
  }

  if (user.role === 'delivery') {
    const partner = await DeliveryPartner.findOne({
      user: user._id,
      approvalStatus: 'approved'
    }).lean()

    if (!partner) return

    const area = partnerArea(partner)

    // Join whenever city/state/country are set — same rules as job matching
    if (cleanPlace(area.city) && cleanPlace(area.state) && cleanPlace(area.country)) {
      socket.join(areaRoom(area.city, area.state, area.country))
    }
  }
}

export const startSocketServer = httpServer => {
  io = new Server(httpServer, {
    cors: { origin: [new URL(env.FRONTEND_URL).origin], credentials: true }
  })

  // Only signed-in people may connect
  io.use(async (socket, next) => {
    try {
      socket.user = await getUserFromToken(socket.handshake.auth.token)
      next()
    } catch {
      next(new Error('Not signed in'))
    }
  })

  io.on('connection', async socket => {
    try {
      await joinRooms(socket, socket.user)
    } catch (error) {
      console.error('Live connection could not join its rooms:', error.message)
    }
  })
}
