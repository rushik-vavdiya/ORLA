import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { recordAudit } from "../audit/audit.service.js";
import { Tenant } from "../tenants/tenant.model.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import * as svc from "./report.service.js";
import { reportPdf } from "./report.pdf.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const read = requirePermission("reports", "read");
const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), group: z.enum(["day", "month"]).optional() }).strict();
const exportQ = q.extend({ format: z.enum(["csv", "pdf"]).default("csv") }).strict();

router.get("/dashboard", read, validate(q, "query"), wrap(async (req, res) => res.json({ data: await svc.dashboard(req.query) })));
router.get("/funnel", read, wrap(async (req, res) => res.json({ data: await svc.funnel() })));
for (const [path, fn] of [["revenue", svc.revenue], ["contacts", svc.contactsGrowth], ["sources", svc.sources], ["sales", svc.sales], ["support", svc.support], ["activity", svc.activityReport]]) {
  router.get(`/${path}`, read, validate(q, "query"), wrap(async (req, res) => res.json({ data: await fn(req.query) })));
}

router.get("/:name/export", requirePermission("reports", "export"), validate(exportQ, "query"), wrap(async (req, res) => {
  const { format, ...range } = req.query;
  const t = await svc.tabular(req.params.name, range);
  await recordAudit({ actor: req.actor, entity: "reports", entityId: null, action: "export", after: { report: t.name, format }, requestId: req.id });
  const file = `orla-${t.name}-${t.meta.from.slice(0, 10)}_${t.meta.to.slice(0, 10)}.${format}`;
  res.set("Content-Disposition", `attachment; filename="${file}"`).set("Cache-Control", "no-store");
  if (format === "pdf") {
    const ws = (await Tenant.findById(currentTenantId()).select("name").lean())?.name;
    return res.type("application/pdf").send(await reportPdf(t, ws));
  }
  res.type("text/csv; charset=utf-8").send("\ufeff" + svc.toCsv(t.rows ?? t.figures));
}));

export default router;
