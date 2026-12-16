import { z } from 'zod'

export const messageSchema = z.strictObject({
  text: z.string().trim().min(1, 'Type a message').max(1000, 'Message is too long')
})

export const chatIdSchema = z.strictObject({
  chatId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID')
})

// The random id a guest's browser keeps to find its own chat again
export const guestIdSchema = z.uuid()
