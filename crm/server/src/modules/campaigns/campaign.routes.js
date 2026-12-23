import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { campaignSchema, patchCampaignSchema, sendCampaignSchema, testCampaignSchema } from "./campaign.validation.js";
import { Campaign } from "./campaign.model.js";
import * as svc from "./campaign.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id });
const present = ({ _id, tenantId, cursorId, ...c }) => ({ id: String(_id), ...c }); // eslint-disable-line no-unused-vars

router.get("/", requirePermission("campaigns", "read"), wrap(async (req, res) => {
  const list = await Campaign.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ data: await Promise.all(list.map(async (c) => ({ ...present(c), stats: await svc.stats(c._id) }))) });
}));
router.post("/", requirePermission("campaigns", "write"), validate(campaignSchema), wrap(async (req, res) => res.status(201).json({ data: present(await svc.createCampaign(req.body, ctx(req))) })));
router.get("/:id", requirePermission("campaigns", "read"), wrap(async (req, res) => {
  const c = await svc.getCampaign(req.params.id);
  res.json({ data: { ...present(c), stats: await svc.stats(c._id), audience: await svc.audienceStats(c) } });
}));
router.patch("/:id", requirePermission("campaigns", "write"), validate(patchCampaignSchema), wrap(async (req, res) => res.json({ data: present(await svc.updateCampaign(req.params.id, req.body, ctx(req))) })));
router.delete("/:id", requirePermission("campaigns", "delete"), wrap(async (req, res) => { await svc.deleteCampaign(req.params.id, ctx(req)); res.status(204).end(); }));
router.post("/:id/test", requirePermission("campaigns", "write"), validate(testCampaignSchema), wrap(async (req, res) => res.json({ data: await svc.sendTest(req.params.id, req.body.to) })));
// Bulk sending needs the "send" permission (owner, admin, manager)
router.post("/:id/send", requirePermission("campaigns", "send"), validate(sendCampaignSchema), wrap(async (req, res) => res.json({ data: present(await svc.startCampaign(req.params.id, req.body, ctx(req))) })));
router.post("/:id/pause", requirePermission("campaigns", "send"), wrap(async (req, res) => res.json({ data: present(await svc.pauseCampaign(req.params.id)) })));
router.post("/:id/resume", requirePermission("campaigns", "send"), wrap(async (req, res) => res.json({ data: present(await svc.resumeCampaign(req.params.id)) })));

export default router;
