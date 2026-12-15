import { z } from 'zod'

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
