
import { z } from "zod";

export const createOrderSchema = z.object({
  addressId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{24}$/,
      "Invalid address ID"
    ),
  // Checkout: cash on delivery places the order now; online uses /payments/checkout/*
  paymentMethod: z.enum(['cod', 'razorpay']).default('cod')
});


export const getMyOrdersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10)
})

export const orderIdSchema = z.object({
  orderId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid order ID')
})

export const cancelSellerOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Give a reason for cancelling').max(300, 'Keep the reason under 300 characters')
})

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-01-31')

export const sellerOrdersQuerySchema = getMyOrdersSchema.extend({
  search: z.string().trim().max(100).optional()
})

export const adminOrderOverviewSchema = z
  .object({
    startDate: dateOnly.optional(),
    endDate: dateOnly.optional(),
    status: z
      .enum(['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'])
      .optional(),
    paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
    search: z.string().trim().max(40).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10)
  })
  .strict()
  .refine(({ startDate, endDate }) => Boolean(startDate) === Boolean(endDate), {
    message: 'Provide both startDate and endDate, or neither',
    path: ['startDate']
  })

// The text inside the label's barcode
export const orderNumberSchema = z
  .object({
    orderNumber: z.string().trim().toUpperCase().regex(/^(MH-\d+-[A-F\d]+|\d{13})$/, 'Not an ORLA order barcode').max(60)
  })
  .strict()
