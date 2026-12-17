import { z } from 'zod'

export const createPaymentSchema = z
  .object({
    orderId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid order ID')
  })
  .strict()

export const verifyPaymentSchema = z
  .object({
    orderId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid order ID'),
    razorpayOrderId: z.string().trim().min(1).max(100),
    razorpayPaymentId: z.string().trim().min(1).max(100),
    razorpaySignature: z.string().trim().min(1).max(200)
  })
  .strict()

export const checkoutCreateSchema = z
  .object({
    addressId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid address ID')
  })
  .strict()

export const checkoutVerifySchema = z
  .object({
    addressId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid address ID'),
    razorpayOrderId: z.string().trim().min(1).max(100),
    razorpayPaymentId: z.string().trim().min(1).max(100),
    razorpaySignature: z.string().trim().min(1).max(200)
  })
  .strict()

export const paymentListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
  .strict()

const dateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .optional()

export const adminPaymentOverviewSchema = z
  .object({
    startDate: dateKey,
    endDate: dateKey,
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
  .strict()
  .refine(
    data =>
      !data.startDate ||
      !data.endDate ||
      data.startDate <= data.endDate,
    { message: 'startDate must be on or before endDate' }
  )
