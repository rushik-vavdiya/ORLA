import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { listMine, markRead } from "./notification.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const oid = z.string().regex(/^[a-f0-9]{24}$/i);

router.get("/", validate(z.object({ limit: z.coerce.number().int().min(1).max(50).default(20), cursor: z.string().max(200).optional(), unread: z.enum(["true"]).optional() }).strict(), "query"), wrap(async (req, res) => {
  const out = await listMine(req.user.id, { ...req.query, unread: !!req.query.unread });
  res.json(out);
}));
router.post("/read", validate(z.object({ ids: z.array(oid).max(100).optional(), all: z.boolean().optional() }).strict().refine((b) => b.all || b.ids?.length, "Give ids or all")), wrap(async (req, res) => res.json({ data: await markRead(req.user.id, req.body) })));

export default router;
