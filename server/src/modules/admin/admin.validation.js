import { z } from 'zod'

// Query dates must look like 2025-03-01 and be a real calendar day (UTC midnight)
const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(
  value => {
    const date = new Date(`${value}T00:00:00.000Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  },
  'Date must be a valid calendar date'
)

export const dashboardStatsQuerySchema = z
  .object({
    startDate: dateOnlySchema.optional(),
    endDate: dateOnlySchema.optional()
  })
  .strict()
  .refine(
    ({ startDate, endDate }) => Boolean(startDate) === Boolean(endDate),
    {
      message: 'Provide both startDate and endDate, or omit both',
      path: ['startDate']
    }
  )
  .refine(
    ({ startDate, endDate }) =>
      !startDate || !endDate || startDate <= endDate,
    {
      message: 'startDate must be on or before endDate',
      path: ['startDate']
    }
  )