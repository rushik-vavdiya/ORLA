export class WebhookVerificationError extends Error {}
export interface WebhookEvent<T = Record<string, unknown>> { id: string; type: string; createdAt: string; data: T }
export function verifyWebhook(rawBody: string | Buffer, signatureHeader: string | undefined, secret: string, opts?: { toleranceSeconds?: number; now?: number }): WebhookEvent;
