import { Router } from "express";
import cors from "cors";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { Tenant } from "../tenants/tenant.model.js";
import contactRoutes from "../contacts/contact.public.routes.js";
import eventRoutes from "../events/event.public.routes.js";
import dealRoutes from "../deals/deal.public.routes.js";
import emailRoutes from "../emails/email.public.routes.js";
import webhookRoutes from "../webhooks/webhook.public.routes.js";
import orderRoutes from "../orders/order.public.routes.js";
import ticketRoutes from "../tickets/ticket.public.routes.js";

/** Public, key-protected Integration API. Mounted at /api/crm/v1. */
const router = Router();

// Preflight carries no key; real requests are origin-checked against the key's allowlist.
router.use(cors({ origin: true, allowedHeaders: ["Authorization", "Content-Type", "X-API-Key", "Idempotency-Key"], maxAge: 600 }));

/** Used by "Test connection": proves the key works and shows what it can do. */
router.get("/me", apiKeyAuth(), async (req, res, next) => {
  try {
    const tenant = await Tenant.findById(req.apiKey.tenantId).lean();
    res.json({ data: { tenant: { name: tenant.name, slug: tenant.slug }, key: { prefix: req.apiKey.prefix, kind: req.apiKey.kind, environment: req.apiKey.environment, scopes: req.apiKey.scopes } } });
  } catch (e) { next(e); }
});

router.use(contactRoutes);
router.use(eventRoutes);
router.use(dealRoutes);
router.use(emailRoutes);
router.use(webhookRoutes);
router.use(orderRoutes);
router.use(ticketRoutes);

export default router;
