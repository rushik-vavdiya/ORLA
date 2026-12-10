import { z } from 'zod'

export const createNewsletterSignupSchema = z
  .object({
    email: z.string().trim().email().max(254).toLowerCase()
  })
  .strict()
