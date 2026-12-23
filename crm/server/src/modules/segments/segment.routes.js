import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission, scopeFilter } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { segmentSchema, patchSegmentSchema, previewSchema, membersSchema, memberListQuery } from "./segment.validation.js";
import { catalogue } from "./segment.query.js";
import * as svc from "./segment.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id });
const present = ({ _id, tenantId, ...s }) => ({ id: String(_id), ...s }); // eslint-disable-line no-unused-vars
const idOf = ({ _id, ...c }) => ({ id: String(_id), ...c });

router.get("/catalogue", requirePermission("segments", "read"), (req, res) => res.json({ data: catalogue() }));
router.post("/preview", requirePermission("segments", "read"), validate(previewSchema), wrap(async (req, res) => res.json({ data: await svc.preview(req.body.filter, scopeFilter(req.user, "contacts")) })));
router.get("/", requirePermission("segments", "read"), wrap(async (req, res) => res.json({ data: (await svc.listSegments()).map(present) })));
router.post("/", requirePermission("segments", "write"), validate(segmentSchema), wrap(async (req, res) => res.status(201).json({ data: present(await svc.createSegment(req.body, ctx(req))) })));
router.patch("/:id", requirePermission("segments", "write"), validate(patchSegmentSchema), wrap(async (req, res) => res.json({ data: present(await svc.updateSegment(req.params.id, req.body, ctx(req))) })));
router.delete("/:id", requirePermission("segments", "delete"), wrap(async (req, res) => { await svc.deleteSegment(req.params.id, ctx(req)); res.status(204).end(); }));
router.get("/:id/members", requirePermission("segments", "read"), validate(memberListQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await svc.members(req.params.id, req.query);
  res.json({ data: items.map(idOf), nextCursor });
}));
router.post("/:id/members", requirePermission("segments", "write"), validate(membersSchema), wrap(async (req, res) => res.json({ data: await svc.addMembers(req.params.id, req.body.contactIds) })));
router.delete("/:id/members", requirePermission("segments", "write"), validate(membersSchema), wrap(async (req, res) => res.json({ data: await svc.removeMembers(req.params.id, req.body.contactIds) })));

export default router;
