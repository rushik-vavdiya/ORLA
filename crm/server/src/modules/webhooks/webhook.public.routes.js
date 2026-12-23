import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { webhookSchema } from "./webhook.validation.js";
import * as svc from "./webhook.service.js";

/** Integrations can manage their own endpoints with a key that has webhooks:manage. */
const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id });

router.get("/webhooks", apiKeyAuth("webhooks:manage"), wrap(async (req, res) => res.json({ data: await svc.listWebhooks() })));
router.post("/webhooks", apiKeyAuth("webhooks:manage"), validate(webhookSchema), wrap(async (req, res) => {
  const { webhook, secret } = await svc.createWebhook(req.body, ctx(req));
  res.status(201).set("Cache-Control", "no-store").json({ data: webhook, secret });
}));
router.delete("/webhooks/:id", apiKeyAuth("webhooks:manage"), wrap(async (req, res) => { await svc.deleteWebhook(req.params.id, ctx(req)); res.status(204).end(); }));

export default router;
