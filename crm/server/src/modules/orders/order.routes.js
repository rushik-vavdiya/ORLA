import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { ordersQuery } from "./order.validation.js";
import { listOrders, getOrder, presentOrder } from "./order.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/", requirePermission("orders", "read"), validate(ordersQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await listOrders(req.query);
  res.json({ data: items.map(presentOrder), nextCursor });
}));
router.get("/:id", requirePermission("orders", "read"), wrap(async (req, res) => res.json({ data: presentOrder(await getOrder(req.params.id)) })));

export default router;
