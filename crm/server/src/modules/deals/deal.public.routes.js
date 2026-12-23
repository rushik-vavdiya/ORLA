import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { publicDealSchema } from "./deal.validation.js";
import { idempotencyKey } from "../events/event.validation.js";
import { BadRequestError } from "../../utils/errors.js";
import { createDeal, presentDeal } from "./deal.service.js";
import { getPipeline } from "./pipeline.service.js";

const router = Router();

router.post("/deals", apiKeyAuth("deals:write"), validate(publicDealSchema), async (req, res, next) => {
  try {
    const raw = req.get("idempotency-key");
    if (raw && !idempotencyKey.safeParse(raw).success) throw new BadRequestError("Invalid Idempotency-Key");
    const { deal, replayed } = await createDeal(req.body, { actor: req.actor, requestId: req.id, ip: req.ip, source: "api", idempotencyKey: raw ? `${req.apiKey.prefix}:${raw}` : undefined });
    if (replayed) res.set("Idempotent-Replayed", "true");
    res.status(replayed ? 200 : 201).json({ data: presentDeal(deal, (await getPipeline(deal.pipelineId)).rotDays), replayed });
  } catch (e) { next(e); }
});

export default router;
