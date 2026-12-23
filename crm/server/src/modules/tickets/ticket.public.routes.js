import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { BadRequestError } from "../../utils/errors.js";
import { idempotencyKey } from "../events/event.validation.js";
import { publicTicketSchema } from "./ticket.validation.js";
import { createTicket, presentTicket } from "./ticket.service.js";

const router = Router();

/** Contact forms, support widgets or any backend can open a ticket. Idempotent with Idempotency-Key. */
router.post("/tickets", apiKeyAuth("tickets:write"), validate(publicTicketSchema), async (req, res, next) => {
  try {
    const raw = req.get("idempotency-key");
    if (raw && !idempotencyKey.safeParse(raw).success) throw new BadRequestError("Invalid Idempotency-Key");
    const { ticket, replayed } = await createTicket(req.body, { actor: req.actor, requestId: req.id, ip: req.ip, source: "api", idempotencyKey: raw ? `${req.apiKey.prefix}:${raw}` : undefined });
    if (replayed) res.set("Idempotent-Replayed", "true");
    const t = presentTicket(ticket);
    res.status(replayed ? 200 : 201).json({ data: { id: t.id, number: t.number, status: t.status, priority: t.priority, sla: t.sla }, replayed });
  } catch (e) { next(e); }
});

export default router;
