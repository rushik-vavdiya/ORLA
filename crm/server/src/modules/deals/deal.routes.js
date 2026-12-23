import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission, scopeFilter } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { createDealSchema, patchDealSchema, moveDealSchema, listDealsQuery, pipelineSchema, patchPipelineSchema, pipelineQuery, forecastQuery } from "./deal.validation.js";
import * as deals from "./deal.service.js";
import * as pipes from "./pipeline.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "ui" });
const scope = (req) => scopeFilter(req.user, "deals");
const dto = async (d) => deals.presentDeal(d, (await pipes.getPipeline(d.pipelineId)).rotDays);

// Pipelines (read: anyone who can read deals, write: settings managers)
router.get("/pipelines", requirePermission("deals", "read"), wrap(async (req, res) => res.json({ data: (await pipes.listPipelines()).map(({ _id, tenantId, stages, ...p }) => ({ id: String(_id), ...p, stages: stages.map(({ _id: sid, ...s }) => ({ id: String(sid), ...s })) })) }))); // eslint-disable-line no-unused-vars
router.post("/pipelines", requirePermission("settings", "manage"), validate(pipelineSchema), wrap(async (req, res) => res.status(201).json({ data: await pipes.createPipeline(req.body, ctx(req)) })));
router.patch("/pipelines/:id", requirePermission("settings", "manage"), validate(patchPipelineSchema), wrap(async (req, res) => res.json({ data: await pipes.updatePipeline(req.params.id, req.body, ctx(req)) })));
router.delete("/pipelines/:id", requirePermission("settings", "manage"), wrap(async (req, res) => { await pipes.deletePipeline(req.params.id, ctx(req)); res.status(204).end(); }));

// Analytics and board (static paths before :id)
router.get("/board", requirePermission("deals", "read"), validate(pipelineQuery, "query"), wrap(async (req, res) => res.json({ data: await deals.board(req.query.pipelineId, scope(req)) })));
router.get("/forecast", requirePermission("deals", "read"), validate(forecastQuery, "query"), wrap(async (req, res) => res.json({ data: await deals.forecast(req.query.pipelineId, scope(req)) })));
router.get("/analytics/stages", requirePermission("deals", "read"), validate(pipelineQuery, "query"), wrap(async (req, res) => res.json({ data: await deals.stageDurations(req.query.pipelineId) })));
router.get("/rotting", requirePermission("deals", "read"), wrap(async (req, res) => res.json({ data: await deals.rottingDeals(scope(req)) })));

router.get("/", requirePermission("deals", "read"), validate(listDealsQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await deals.listDeals(req.query, scope(req));
  res.json({ data: await Promise.all(items.map(dto)), nextCursor });
}));
router.post("/", requirePermission("deals", "write"), validate(createDealSchema), wrap(async (req, res) => {
  const { deal } = await deals.createDeal({ ownerId: req.user.id, ...req.body }, ctx(req));
  res.status(201).json({ data: await dto(deal) });
}));
router.get("/:id", requirePermission("deals", "read"), wrap(async (req, res) => res.json({ data: await dto(await deals.getDeal(req.params.id, scope(req))) })));
router.patch("/:id", requirePermission("deals", "write"), validate(patchDealSchema), wrap(async (req, res) => res.json({ data: await dto(await deals.updateDeal(req.params.id, req.body, ctx(req), scope(req))) })));
router.post("/:id/move", requirePermission("deals", "write"), validate(moveDealSchema), wrap(async (req, res) => res.json({ data: await dto(await deals.moveDeal(req.params.id, req.body, ctx(req), scope(req))) })));
router.delete("/:id", requirePermission("deals", "delete"), wrap(async (req, res) => { await deals.deleteDeal(req.params.id, ctx(req), scope(req)); res.status(204).end(); }));

export default router;
