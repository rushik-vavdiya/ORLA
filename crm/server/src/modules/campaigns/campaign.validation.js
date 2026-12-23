import { z } from "zod";

const oid = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const campaignSchema = z.object({
  name: z.string().trim().min(1).max(120), subject: z.string().trim().min(1).max(300), bodyHtml: z.string().min(1).max(200_000),
  segmentId: oid, templateId: oid.optional(), requireConsent: z.boolean().default(true),
}).strict();
export const patchCampaignSchema = campaignSchema.partial().strict();
export const sendCampaignSchema = z.object({ scheduledAt: z.coerce.date().optional() }).strict();
export const testCampaignSchema = z.object({ to: z.string().email() }).strict();
