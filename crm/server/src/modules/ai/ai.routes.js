import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission, scopeFilter } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { recordAudit } from "../audit/audit.service.js";
import * as ai from "./ai.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const scope = (req) => scopeFilter(req.user, "contacts");
const read = requirePermission("contacts", "read");
const oid = z.string().regex(/^[a-f0-9]{24}$/i);

router.get("/status", wrap(async (req, res) => res.json({ data: await ai.status() })));
router.put("/settings", requirePermission("settings", "manage"), validate(z.object({ enabled: z.boolean() }).strict()), wrap(async (req, res) => {
  await ai.setEnabled(req.body.enabled);
  await recordAudit({ actor: req.actor, entity: "settings", entityId: null, action: "update", after: { aiEnabled: req.body.enabled }, requestId: req.id });
  res.json({ data: await ai.status() });
}));

router.post("/search", read, validate(z.object({ query: z.string().trim().min(3).max(300) }).strict()), wrap(async (req, res) => res.json({ data: await ai.naturalLanguageSearch(req.body.query, req.user) })));
router.get("/duplicates", read, validate(z.object({ contactId: oid.optional(), limit: z.coerce.number().int().min(1).max(50).default(20) }).strict(), "query"), wrap(async (req, res) => res.json({ data: await ai.findDuplicates(req.query, scope(req)) })));
router.get("/contacts/:id/summary", read, wrap(async (req, res) => res.json({ data: await ai.summarize(req.params.id, req.user, scope(req)) })));
router.get("/contacts/:id/score", read, wrap(async (req, res) => res.json({ data: await ai.explainScore(req.params.id, req.user, scope(req)) })));
router.get("/contacts/:id/next-action", read, wrap(async (req, res) => res.json({ data: await ai.nextBestAction(req.params.id, req.user, scope(req)) })));
router.post("/contacts/:id/draft-email", read, validate(z.object({ goal: z.string().trim().min(3).max(300), tone: z.enum(["friendly", "formal", "short"]).default("friendly") }).strict()), wrap(async (req, res) => res.json({ data: await ai.draftEmail(req.params.id, req.body, req.user, scope(req)) })));

export default router;
