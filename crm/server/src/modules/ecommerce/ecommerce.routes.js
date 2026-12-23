import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as svc from "./ecommerce.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const read = requirePermission("ecommerce", "read");

router.get("/overview", read, wrap(async (req, res) => res.json({ data: await svc.overview() })));
router.get("/rfm", read, wrap(async (req, res) => res.json({ data: await svc.rfmOverview() })));
// Recalculation scans every order, so it needs the "send" level (manager and above)
router.post("/rfm/recompute", requirePermission("ecommerce", "send"), wrap(async (req, res) => { const n = await svc.computeRfm(); res.json({ data: { customers: n, ...(await svc.rfmOverview()) } }); }));
router.get("/affinity", read, validate(z.object({ sku: z.string().max(100).optional(), limit: z.coerce.number().int().min(1).max(100).default(20) }).strict(), "query"), wrap(async (req, res) => res.json({ data: await svc.affinity(req.query) })));
router.get("/cohorts", read, validate(z.object({ months: z.coerce.number().int().min(2).max(36).default(12) }).strict(), "query"), wrap(async (req, res) => res.json({ data: await svc.cohorts(req.query) })));
router.get("/carts", read, wrap(async (req, res) => res.json({ data: await svc.cartStats() })));
router.get("/products", read, wrap(async (req, res) => res.json({ data: await svc.topProducts({ limit: 20 }) })));

export default router;
