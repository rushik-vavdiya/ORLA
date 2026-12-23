import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { webhookSchema, patchWebhookSchema, deliveriesQuery } from "./webhook.validation.js";
import { WEBHOOK_EVENTS } from "./webhook.events.js";
import * as svc from "./webhook.service.js";

const router = Router();
router.use(requireAuth, requirePermission("settings", "manage"));
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id });
const withId = ({ _id, tenantId, payload, ...d }) => ({ id: String(_id), ...d, ...(payload && { payload }) }); // eslint-disable-line no-unused-vars

router.get("/events", (req, res) => res.json({ data: WEBHOOK_EVENTS }));
router.get("/deliveries", validate(deliveriesQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await svc.deliveries(req.query);
  res.json({ data: items.map(withId), nextCursor });
}));
router.post("/deliveries/:id/resend", wrap(async (req, res) => res.status(201).json({ data: withId(await svc.resend(req.params.id)) })));
router.get("/", wrap(async (req, res) => res.json({ data: await svc.listWebhooks() })));
// The signing secret is in this response only.
router.post("/", validate(webhookSchema), wrap(async (req, res) => { const { webhook, secret } = await svc.createWebhook(req.body, ctx(req)); res.status(201).set("Cache-Control", "no-store").json({ data: webhook, secret }); }));
router.patch("/:id", validate(patchWebhookSchema), wrap(async (req, res) => res.json({ data: await svc.updateWebhook(req.params.id, req.body, ctx(req)) })));
router.post("/:id/rotate-secret", wrap(async (req, res) => { const { webhook, secret } = await svc.rotateSecret(req.params.id, ctx(req)); res.set("Cache-Control", "no-store").json({ data: webhook, secret }); }));
router.post("/:id/test", wrap(async (req, res) => res.status(202).json({ data: withId(await svc.sendTest(req.params.id)) })));
router.delete("/:id", wrap(async (req, res) => { await svc.deleteWebhook(req.params.id, ctx(req)); res.status(204).end(); }));

export default router;
