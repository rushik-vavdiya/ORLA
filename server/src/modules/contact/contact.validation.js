import { z } from 'zod'

/** Body for the public contact form */
export const createContactSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    whatsappNumber: z
      .string()
      .trim()
      .max(25)
      .regex(/^(?:\+?[0-9\s().-]{7,25})?$/)
      .optional(),
    about: z.enum([
      'An order',
      'Shopping on ORLA',
      'Selling on ORLA',
      'Something else'
    ]),
    message: z.string().trim().min(5).max(5000)
  })
  .strict()

export const replyContactSchema = z
  .object({
    subject: z
      .string()
      .trim()
      .min(1, 'Subject is required')
      .max(150)
      .refine(subject => !/[\r\n]/.test(subject), 'Subject cannot contain line breaks'),
    message: z.string().trim().min(1, 'Write your reply').max(5000)
  })
  .strict()

export const contactIdSchema = z
  .object({
    contactId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid message ID')
  })
  .strict()