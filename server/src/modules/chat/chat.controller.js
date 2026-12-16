import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  getAllChats,
  getChatMessages,
  getMyChat,
  readChatByAdmin,
  readMyChat,
  sendAdminMessage,
  sendMyMessage
} from './chat.service.js'
import { emitMessage, emitRead } from './chat.socket.js'

export const getMyChatController = asyncHandler(async (req, res) => {
  const result = await getMyChat(req.chatOwner)

  return sendResponse(req, res, 200, 'Chat fetched successfully', result)
})

export const sendMyMessageController = asyncHandler(async (req, res) => {
  const result = await sendMyMessage(req.chatOwner, req.validated.body.text)
  emitMessage(result)

  return sendResponse(req, res, 201, 'Message sent', result.message)
})

export const readMyChatController = asyncHandler(async (req, res) => {
  await readMyChat(req.chatOwner)

  return sendResponse(req, res, 200, 'Chat marked as read', null)
})

export const getAllChatsController = asyncHandler(async (req, res) => {
  const chats = await getAllChats()

  return sendResponse(req, res, 200, 'Chats fetched successfully', chats)
})

export const getChatMessagesController = asyncHandler(async (req, res) => {
  const messages = await getChatMessages(req.validated.params.chatId)

  return sendResponse(req, res, 200, 'Messages fetched successfully', messages)
})

export const sendAdminMessageController = asyncHandler(async (req, res) => {
  const result = await sendAdminMessage(req.validated.params.chatId, req.validated.body.text)
  emitMessage(result)

  return sendResponse(req, res, 201, 'Reply sent', result.message)
})

export const readChatController = asyncHandler(async (req, res) => {
  const { chatId } = req.validated.params

  await readChatByAdmin(chatId)
  emitRead(chatId)

  return sendResponse(req, res, 200, 'Chat marked as read', null)
})
