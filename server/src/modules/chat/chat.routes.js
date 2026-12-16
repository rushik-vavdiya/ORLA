import { Router } from 'express'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  getAllChatsController,
  getChatMessagesController,
  getMyChatController,
  readChatController,
  readMyChatController,
  sendAdminMessageController,
  sendMyMessageController
} from './chat.controller.js'
import { identifyVisitor, messageLimiter } from './chat.middleware.js'
import { chatIdSchema, messageSchema } from './chat.validation.js'

const router = Router()

// Website visitor (guest or signed in)
router.get('/me', identifyVisitor, getMyChatController)
router.post('/me/messages', messageLimiter, identifyVisitor, validate(messageSchema), sendMyMessageController)
router.patch('/me/read', identifyVisitor, readMyChatController)

// Admin only
router.use('/admin', authenticate, authorizeRoles('admin'))
router.get('/admin', getAllChatsController)
router.get('/admin/:chatId/messages', validate(chatIdSchema, 'params'), getChatMessagesController)
router.post(
  '/admin/:chatId/messages',
  validate(chatIdSchema, 'params'),
  validate(messageSchema),
  sendAdminMessageController
)
router.patch('/admin/:chatId/read', validate(chatIdSchema, 'params'), readChatController)

export default router
