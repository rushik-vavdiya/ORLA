import { z } from 'zod'

const addressSchema = z
  .object({
    addressLine1: z.string().trim().min(1).max(200),
    addressLine2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().max(100).optional().default(''),
    postalCode: z.string().trim().max(20).optional().default(''),
    country: z.string().trim().min(2).max(100)
  })
  .strict()

export const applyForDeliverySchema = z
  .object({
    fullName: z.string().trim().min(2).max(80),
    phone: z
      .string()
      .trim()
      .min(8)
      .max(20)
      .regex(/^[0-9+\-\s()]{8,20}$/, 'Invalid phone number'),
    email: z.string().trim().email().max(254),
    vehicleType: z.enum(['bike', 'scooter', 'car', 'van']),
    vehicleNumber: z.string().trim().max(32).optional().default(''),
    city: z.string().trim().min(1).max(100),
    address: addressSchema.optional(),
    notes: z.string().trim().max(1000).optional().default('')
  })
  .strict()

export const deliveryIdSchema = z.object({
  deliveryId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid delivery partner ID')
})

export const assignmentIdSchema = z.object({
  assignmentId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid assignment ID')
})

export const myAssignmentsQuerySchema = z
  .object({
    status: z.enum(['active', 'out_for_delivery', 'completed', 'all']).optional().default('all')
  })
  .strict()

export const rejectDeliverySchema = z
  .object({
    reason: z
      .string({ error: 'Please give a reason for rejecting' })
      .trim()
      .min(10, 'Reason must be at least 10 characters')
      .max(500, 'Reason cannot exceed 500 characters')
  })
  .strict()

export const getDeliveryPartnersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    approvalStatus: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
    sortBy: z.enum(['createdAt', 'fullName', 'approvalStatus']).default('createdAt'),
    order: z.enum(['asc', 'desc']).default('desc')
  })
  .strict()
