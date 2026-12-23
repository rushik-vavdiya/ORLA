import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { inboundSchema } from "./email.validation.js";
import { receiveEmail } from "./email.service.js";

const router = Router();

/** Inbound mail: point any inbound-parse provider (or your own mail handler) here. */
router.post("/emails/inbound", apiKeyAuth("emails:write"), validate(inboundSchema), async (req, res, next) => {
  try {
    const out = await receiveEmail(req.body, { actor: req.actor, requestId: req.id, ip: req.ip });
    res.status(out.duplicate ? 200 : 201).json({ data: out.duplicate ? null : { id: String(out.message._id), threadId: String(out.message.threadId), contactId: out.contactId }, duplicate: !!out.duplicate });
  } catch (e) { next(e); }
});

export default router;
