import { Chat, ChatMessage } from './chat.model.js'
import User from '../user/user.model.js'
import { ApiError } from '../../utils/ApiError.js'

// "owner" is { user: userId } or { guestId }

const getName = async owner => {
  if (!owner.user) {
    return `Guest ${owner.guestId.slice(0, 4)}`
  }

  const user = await User.findById(owner.user).select('name').lean()

  return user?.name || 'Customer'
}

// The newest 100 messages, oldest first
const getMessages = async chatId => {
  const messages = await ChatMessage.find({ chat: chatId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .lean()

  return messages.reverse()
}

const findChatById = async chatId => {
  const chat = await Chat.findById(chatId).lean()

  if (!chat) {
    throw new ApiError(404, 'Chat not found')
  }

  return chat
}

// Saves one message and updates the chat's preview and unread count
const addMessage = async (chatId, sender, text) => {
  const message = await ChatMessage.create({ chat: chatId, sender, text })
  const unreadField = sender === 'customer' ? 'unreadForAdmin' : 'unreadForCustomer'

  const chat = await Chat.findByIdAndUpdate(
    chatId,
    {
      $set: { lastMessage: text, lastMessageAt: message.createdAt },
      $inc: { [unreadField]: 1 }
    },
    { returnDocument: 'after' }
  ).lean()

  return { chat, message: message.toObject() }
}

// ---------- Website visitor ----------

export const getMyChat = async owner => {
  const chat = await Chat.findOne(owner).lean()

  if (!chat) {
    return { chat: null, messages: [] }
  }

  return { chat, messages: await getMessages(chat._id) }
}

export const sendMyMessage = async (owner, text) => {
  let chat = await Chat.findOne(owner).lean()

  // The chat is created with the first message
  if (!chat) {
    chat = await Chat.create({ ...owner, name: await getName(owner) })
  }

  return addMessage(chat._id, 'customer', text)
}

export const readMyChat = async owner => {
  await Chat.updateOne(owner, { $set: { unreadForCustomer: 0 } })
}

// ---------- Admin ----------

export const getAllChats = async () => {
  return Chat.find()
    .populate('user', 'name email')
    .sort({ lastMessageAt: -1 })
    .limit(200)
    .lean()
}

export const getChatMessages = async chatId => {
  await findChatById(chatId)

  return getMessages(chatId)
}

export const sendAdminMessage = async (chatId, text) => {
  await findChatById(chatId)

  return addMessage(chatId, 'admin', text)
}

export const readChatByAdmin = async chatId => {
  await findChatById(chatId)
  await Chat.updateOne({ _id: chatId }, { $set: { unreadForAdmin: 0 } })
}
