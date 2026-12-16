import { rateLimit } from 'express-rate-limit'
import { authenticate } from '../../middlewares/auth.middleware.js'
import { ApiError } from '../../utils/ApiError.js'
import { guestIdSchema } from './chat.validation.js'

// Signed in: the chat belongs to the account. Guest: to the id their browser sends.
export const identifyVisitor = (req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, error => {
      if (error) return next(error)

      req.chatOwner = { user: req.auth.userId }
      next()
    })
  }

  const guestId = guestIdSchema.safeParse(req.headers['x-chat-guest'])

  if (!guestId.success) {
    return next(new ApiError(400, 'Chat id is missing'))
  }

  req.chatOwner = { guestId: guestId.data }
  next()
}

// Stops one person from flooding the chat
export const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages. Please wait a minute.' }
})
