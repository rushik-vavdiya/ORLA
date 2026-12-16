import mongoose from 'mongoose'

// One conversation between a website visitor and the admin team.
// A signed-in visitor is found by "user", a guest by "guestId".
const chatSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    guestId: { type: String },
    name: { type: String, required: true },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    unreadForAdmin: { type: Number, default: 0 },
    unreadForCustomer: { type: Number, default: 0 }
  },
  { timestamps: true }
)

// sparse = the rule only counts for chats that have this field
chatSchema.index({ user: 1 }, { unique: true, sparse: true })
chatSchema.index({ guestId: 1 }, { unique: true, sparse: true })
chatSchema.index({ lastMessageAt: -1 })

const chatMessageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
    sender: { type: String, enum: ['customer', 'admin'], required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 }
  },
  { timestamps: true }
)

chatMessageSchema.index({ chat: 1, createdAt: -1 })

export const Chat = mongoose.model('Chat', chatSchema)
export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema)
