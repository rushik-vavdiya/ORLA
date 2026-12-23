import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { homeOverview, findDuplicates } from "./home.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/", requirePermission("contacts", "read"), wrap(async (req, res) => res.json({ data: await homeOverview() })));
router.get("/duplicates", requirePermission("contacts", "write"), wrap(async (req, res) => res.json({ data: await findDuplicates() })));

export default router;
