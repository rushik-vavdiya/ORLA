import { z } from "zod";

export const webhookSchema = z.object({
  url: z.string().url().max(2000), description: z.string().trim().max(200).optional(),
  events: z.array(z.string().max(60)).min(1).max(40), active: z.boolean().optional(),
}).strict();
export const patchWebhookSchema = webhookSchema.partial().strict();
export const deliveriesQuery = z.object({
  webhookId: z.string().regex(/^[a-f0-9]{24}$/i).optional(), status: z.enum(["pending", "success", "failed", "dead"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(200).optional(),
}).strict();
