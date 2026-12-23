import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission, assertCan, scopeFilter, filterFields } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { z } from "zod";
import { createContactSchema, patchContactSchema, listContactsQuery, mergeSchema, noteSchema } from "./contact.validation.js";
import { upsertContact, listContacts, getContact, updateContact, deleteContact, mergeContacts, timeline, addNote } from "./contact.service.js";
import express from "express";
import { previewCsv, importCsv, exportCsv, bulk, bulkSchema, mappingSchema } from "./contact.io.js";
import { recordAudit } from "../audit/audit.service.js";
import { BadRequestError } from "../../utils/errors.js";
import { presentContact } from "./contact.present.js";

/** Web app contacts API. RBAC (permission, record scope, field rules) is applied here. */
const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "ui" });
const scope = (req) => scopeFilter(req.user, "contacts");
const out = (req, c, fields) => filterFields(req.user, "contacts", presentContact(c, fields));

router.get("/", requirePermission("contacts", "read"), validate(listContactsQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await listContacts(req.query, scope(req));
  res.json({ data: items.map((c) => out(req, c, req.query.fields)), nextCursor });
}));
router.post("/", requirePermission("contacts", "write"), validate(createContactSchema), wrap(async (req, res) => {
  const body = { ...req.body, ownerId: req.body.ownerId ?? req.user.id };
  const { contact, created } = await upsertContact(body, ctx(req));
  res.status(created ? 201 : 200).json({ data: out(req, contact), created });
}));
// ---- CSV import / export and bulk actions (static paths before /:id) ----
const csvBody = express.text({ type: ["text/csv", "text/plain"], limit: "5mb" });
const needCsv = (req) => { if (typeof req.body !== "string" || !req.body.trim()) throw new BadRequestError("Send the CSV as the request body with Content-Type: text/csv"); return req.body; };
router.post("/import/preview", requirePermission("contacts", "write"), csvBody, wrap(async (req, res) => res.json({ data: previewCsv(needCsv(req)) })));
router.post("/import", requirePermission("contacts", "write"), csvBody, wrap(async (req, res) => {
  const text = needCsv(req);
  const opts = z.object({ mapping: z.string().transform((s, c) => { try { return JSON.parse(s); } catch { c.addIssue({ code: "custom", message: "mapping must be JSON" }); return z.NEVER; } }).pipe(mappingSchema), dryRun: z.enum(["true", "false"]).default("false").transform((v) => v === "true"), tags: z.string().max(500).optional().transform((v) => (v ? v.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20) : [])), source: z.string().max(60).optional() }).strict().parse(req.query);
  const result = await importCsv(text, opts, ctx(req));
  if (!opts.dryRun) await recordAudit({ actor: req.actor, entity: "contacts", entityId: null, action: "create", after: { import: { rows: result.rows, created: result.created, updated: result.updated, failed: result.failed } }, requestId: req.id });
  res.json({ data: result });
}));
router.get("/export", requirePermission("contacts", "export"), validate(listContactsQuery.omit({ limit: true, cursor: true, fields: true }).strict(), "query"), wrap(async (req, res) => {
  res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orla-contacts-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" });
  const n = await exportCsv(req.query, scope(req), (chunk) => res.write(chunk));
  await recordAudit({ actor: req.actor, entity: "contacts", entityId: null, action: "export", after: { rows: n }, requestId: req.id });
  res.end();
}));
router.post("/bulk", validate(bulkSchema), wrap(async (req, res) => {
  assertCan(req.user, "contacts", req.body.action === "delete" ? "delete" : "write");
  res.json({ data: await bulk(req.body, ctx(req), scope(req)) });
}));

router.post("/merge", requirePermission("contacts", "write"), validate(mergeSchema), wrap(async (req, res) =>
  res.json({ data: out(req, await mergeContacts(req.body.primaryId, req.body.duplicateId, ctx(req))) })));
router.get("/:id", requirePermission("contacts", "read"), wrap(async (req, res) => res.json({ data: out(req, await getContact(req.params.id, scope(req))) })));
router.patch("/:id", requirePermission("contacts", "write"), validate(patchContactSchema), wrap(async (req, res) =>
  res.json({ data: out(req, await updateContact(req.params.id, req.body, ctx(req), scope(req))) })));
router.delete("/:id", requirePermission("contacts", "delete"), wrap(async (req, res) => { await deleteContact(req.params.id, ctx(req), scope(req)); res.status(204).end(); }));
router.get("/:id/timeline", requirePermission("contacts", "read"), validate(z.object({ cursor: z.string().max(200).optional(), limit: z.coerce.number().int().min(1).max(100).default(30) }), "query"), wrap(async (req, res) => {
  await getContact(req.params.id, scope(req));
  const { items, nextCursor } = await timeline(req.params.id, req.query);
  res.json({ data: items.map(({ _id, tenantId, ...a }) => ({ id: String(_id), ...a })), nextCursor }); // eslint-disable-line no-unused-vars
}));
router.post("/:id/notes", requirePermission("contacts", "write"), validate(noteSchema), wrap(async (req, res) => {
  await getContact(req.params.id, scope(req));
  res.status(201).json({ data: await addNote(req.params.id, req.body.body, ctx(req)) });
}));

export default router;
