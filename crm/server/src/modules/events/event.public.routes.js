import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { BadRequestError } from "../../utils/errors.js";
import { trackEventSchema, idempotencyKey } from "./event.validation.js";
import { trackEvent } from "./event.service.js";

const router = Router();

router.post("/events", apiKeyAuth("events:write"), validate(trackEventSchema), async (req, res, next) => {
  try {
    const raw = req.get("idempotency-key");
    if (raw && !idempotencyKey.safeParse(raw).success) throw new BadRequestError("Invalid Idempotency-Key");
    // Scoped per key so two integrations can reuse the same string.
    const key = raw ? `${req.apiKey.prefix}:${raw}` : undefined;
    const out = await trackEvent(req.body, { actor: req.actor, requestId: req.id, ip: req.ip, idempotencyKey: key });
    if (out.replayed) res.set("Idempotent-Replayed", "true");
    res.status(out.replayed ? 200 : 202).json({ data: { id: String(out.activity._id), type: out.activity.title, contactId: out.contactId, occurredAt: out.activity.occurredAt }, replayed: out.replayed });
  } catch (e) { next(e); }
});

export default router;
