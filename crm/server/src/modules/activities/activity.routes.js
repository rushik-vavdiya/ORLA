import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission, scopeFilter } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { createActivitySchema, patchActivitySchema, listActivitiesQuery, dayQuery } from "./activity.validation.js";
import * as svc from "./activity.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "ui" });
const scope = (req) => scopeFilter(req.user, "activities", "assigneeId");
const present = ({ _id, tenantId, ...a }) => ({ id: String(_id), ...a }); // eslint-disable-line no-unused-vars

router.get("/today", requirePermission("activities", "read"), validate(dayQuery, "query"), wrap(async (req, res) => {
  const v = await svc.todayView(req.user, req.query);
  res.json({ data: { counts: v.counts, overdue: v.overdue.map(present), today: v.today.map(present), reminders: v.reminders.map(present), upcoming: v.upcoming.map(present) } });
}));
router.get("/", requirePermission("activities", "read"), validate(listActivitiesQuery, "query"), wrap(async (req, res) =>
  res.json({ data: (await svc.listActivities(req.query, req.user, scope(req))).map(present) })));
router.post("/", requirePermission("activities", "write"), validate(createActivitySchema), wrap(async (req, res) =>
  res.status(201).json({ data: present(await svc.createActivity(req.body, ctx(req))) })));
router.patch("/:id", requirePermission("activities", "write"), validate(patchActivitySchema), wrap(async (req, res) =>
  res.json({ data: present(await svc.updateActivity(req.params.id, req.body, ctx(req), scope(req))) })));
router.post("/:id/complete", requirePermission("activities", "write"), wrap(async (req, res) => {
  const { task, next } = await svc.completeTask(req.params.id, ctx(req), scope(req));
  res.json({ data: present(task), next: next && present(next) });
}));
router.post("/:id/reopen", requirePermission("activities", "write"), wrap(async (req, res) => res.json({ data: present(await svc.reopenTask(req.params.id, ctx(req), scope(req))) })));
router.delete("/:id", requirePermission("activities", "delete"), wrap(async (req, res) => { await svc.deleteActivity(req.params.id, ctx(req), scope(req)); res.status(204).end(); }));

export default router;
