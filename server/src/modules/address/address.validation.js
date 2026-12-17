import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const addressFields = {
  label: z.enum(["home", "work", "other"]),
  fullName: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Invalid phone number"),
  addressLine1: z.string().trim().min(1).max(200),
  addressLine2: z.string().trim().max(200),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().min(3).max(12),
  country: z.string().trim().min(1).max(100),
};

/** Body for POST /addresses */
export const createAddressSchema = z
  .object({
    ...addressFields,
    label: addressFields.label.optional(),
    addressLine2: addressFields.addressLine2.optional(),
    country: addressFields.country.optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

/**
 * Body for PATCH /addresses/:addressId
 * isDefault can only be set to true (never switched off directly).
 */
export const updateAddressSchema = z
  .object(
    Object.fromEntries(
      Object.entries(addressFields).map(([key, schema]) => [
        key,
        schema.optional(),
      ])
    )
  )
  .extend({
    isDefault: z.literal(true).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

/** Params for /:addressId */
export const addressIdSchema = z
  .object({
    addressId: objectIdSchema,
  })
  .strict();
