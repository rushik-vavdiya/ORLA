import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { orderSchema, cartSchema } from "./order.validation.js";
import { upsertOrder, upsertCart, presentOrder } from "./order.service.js";

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "api" });

// Idempotent by externalId: send the same order again (or with a new status) to update it.
router.post("/orders", apiKeyAuth("orders:write"), validate(orderSchema), wrap(async (req, res) => {
  const { order, created, changed } = await upsertOrder(req.body, ctx(req));
  res.status(created ? 201 : 200).json({ data: presentOrder(order), created, changed });
}));

router.post("/carts", apiKeyAuth("carts:write"), validate(cartSchema), wrap(async (req, res) => {
  const { cart } = await upsertCart(req.body, ctx(req));
  res.json({ data: { id: String(cart._id), status: cart.status, total: cart.total, items: cart.items.length, lastUpdatedAt: cart.lastUpdatedAt } });
}));

export default router;
