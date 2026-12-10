
import { z } from "zod";

export const createOrderSchema = z.object({
  addressId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{24}$/,
      "Invalid address ID"
    ),
});


export const getMyOrdersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10)
})

export const orderIdSchema = z.object({
  orderId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid order ID')
})