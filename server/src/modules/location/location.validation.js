import { z } from 'zod'

export const cityAreasSchema = z.object({
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  country: z.string().trim().max(100).optional().default('India')
})
