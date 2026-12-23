import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { NotFoundError } from "../../utils/errors.js";
import { encrypt } from "../../utils/crypto.js";
import { cleanHtml } from "./html.js";
import { variablesIn } from "../../utils/template.js";
import { EmailConfig, EmailTemplate } from "./email.models.js";
import { getMailer, verifySmtp } from "./transport.js";
import { emailConfigSchema, templateSchema, patchTemplateSchema, sendEmailSchema, testSendSchema, threadsQuery } from "./email.validation.js";
import * as svc from "./email.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const withId = ({ _id, tenantId, ...o }) => ({ id: String(_id), ...o }); // eslint-disable-line no-unused-vars
const cfgView = (c) => (c ? { host: c.host, port: c.port, secure: c.secure, user: c.user, fromName: c.fromName, fromEmail: c.fromEmail, replyTo: c.replyTo, hasPassword: !!c.passEnc } : null);

// --- SMTP settings (settings managers only). The password is write-only.
router.get("/settings", requirePermission("settings", "manage"), wrap(async (req, res) => {
  const cfg = await EmailConfig.findOne().select("+passEnc").lean();
  res.json({ data: { config: cfgView(cfg), mode: (await getMailer()).mode } });
}));
router.put("/settings", requirePermission("settings", "manage"), validate(emailConfigSchema), wrap(async (req, res) => {
  const { pass, ...rest } = req.body;
  const set = { ...rest, ...(pass !== undefined && { passEnc: pass ? encrypt(pass) : undefined }) };
  const cfg = await EmailConfig.findOneAndUpdate({}, { $set: set }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).select("+passEnc").lean();
  res.json({ data: { config: cfgView(cfg), mode: (await getMailer()).mode } });
}));
router.post("/settings/verify", requirePermission("settings", "manage"), wrap(async (req, res) => { await verifySmtp(); res.json({ data: { ok: true } }); }));

// --- Templates
router.get("/templates", requirePermission("emails", "read"), wrap(async (req, res) => res.json({ data: (await svc.listTemplates()).map((t) => ({ ...withId(t), variables: variablesIn(t.subject + t.bodyHtml) })) })));
router.post("/templates", requirePermission("emails", "write"), validate(templateSchema), wrap(async (req, res) =>
  res.status(201).json({ data: withId((await EmailTemplate.create({ ...req.body, bodyHtml: cleanHtml(req.body.bodyHtml), createdBy: req.user.id })).toObject()) })));
router.patch("/templates/:id", requirePermission("emails", "write"), validate(patchTemplateSchema), wrap(async (req, res) => {
  const patch = { ...req.body, ...(req.body.bodyHtml && { bodyHtml: cleanHtml(req.body.bodyHtml) }) };
  const t = await EmailTemplate.findOneAndUpdate({ _id: req.params.id }, { $set: patch }, { returnDocument: "after" }).lean();
  if (!t) throw new NotFoundError("Template not found");
  res.json({ data: withId(t) });
}));
router.delete("/templates/:id", requirePermission("emails", "delete"), wrap(async (req, res) => {
  if (!(await EmailTemplate.findOneAndDelete({ _id: req.params.id }))) throw new NotFoundError("Template not found");
  res.status(204).end();
}));

// --- Sending and inbox
router.post("/send", requirePermission("emails", "write"), validate(sendEmailSchema), wrap(async (req, res) => {
  const m = await svc.sendOneToOne(req.body, req.user);
  res.status(201).json({ data: { id: String(m._id), threadId: String(m.threadId), messageId: m.messageId, status: m.status } });
}));
router.post("/test", requirePermission("settings", "manage"), validate(testSendSchema), wrap(async (req, res) => {
  const { transport, from } = await getMailer();
  const info = await transport.sendMail({ from, to: req.body.to, subject: "ORLA CRM test email", text: "Your email settings work." });
  res.json({ data: { ok: true, messageId: info.messageId } });
}));
router.get("/threads", requirePermission("emails", "read"), validate(threadsQuery, "query"), wrap(async (req, res) => res.json({ data: await svc.listThreads(req.query) })));
router.get("/threads/:id", requirePermission("emails", "read"), wrap(async (req, res) => res.json({ data: await svc.getThread(req.params.id) })));

export default router;
