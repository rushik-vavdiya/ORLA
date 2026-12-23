import { Router } from "express";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, COOKIE } from "../auth/user.auth.js";
import { requirePermission, can, ROLES } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { recordAudit } from "../audit/audit.service.js";
import { SavedView, CustomFieldDef } from "./workspace.models.js";
import { Tenant } from "../tenants/tenant.model.js";
import { User } from "../users/user.model.js";
import { Contact } from "../contacts/contact.model.js";
import { ApiKey, ApiRequestLog } from "../apikeys/apiKey.model.js";
import { AuditLog } from "../audit/auditLog.model.js";
import { KEY_RE, sha256, hashesEqual } from "../apikeys/apiKey.service.js";
import { disconnectUser } from "../../realtime/socket.js";
import { currentTenantId } from "../../utils/tenantContext.js";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from "../../utils/errors.js";
import { env } from "../../config/env.js";
import { paginate } from "../../utils/pagination.js";

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const oid = z.string().regex(/^[a-f0-9]{24}$/i);
const withId = (d) => { const { _id, tenantId, ...r } = d.toObject ? d.toObject() : d; return { id: String(_id), ...r }; }; // eslint-disable-line no-unused-vars
const ctx = (req) => ({ actor: req.actor, requestId: req.id });
const audit = (req, entity, entityId, action, after, before) => recordAudit({ actor: req.actor, entity, entityId, action, before, after, requestId: req.id });

// ===================== saved views =====================
export const viewsRouter = Router();
viewsRouter.use(requireAuth);
const viewBody = z.object({ name: z.string().trim().min(1).max(80), resource: z.enum(["contacts", "deals", "tickets", "companies"]), shared: z.boolean().default(false),
  query: z.record(z.string().max(60), z.union([z.string().max(200), z.number(), z.boolean()])).refine((o) => Object.keys(o).length <= 20).default({}), columns: z.array(z.string().max(40)).max(30).default([]), sort: z.string().max(40).optional() }).strict();
const mineOrShared = (req) => ({ $or: [{ userId: req.user.id }, { shared: true }] });
viewsRouter.get("/", validate(z.object({ resource: z.enum(["contacts", "deals", "tickets", "companies"]).optional() }).strict(), "query"), wrap(async (req, res) =>
  res.json({ data: (await SavedView.find({ ...mineOrShared(req), ...(req.query.resource && { resource: req.query.resource }) }).sort({ name: 1 }).lean()).map((v) => ({ ...withId(v), mine: String(v.userId) === req.user.id })) })));
viewsRouter.post("/", validate(viewBody), wrap(async (req, res) => {
  if (req.body.shared && !can(req.user.role, "settings", "manage") && req.user.role !== "manager") throw new ForbiddenError("Only managers and admins can share views");
  res.status(201).json({ data: withId(await SavedView.create({ ...req.body, userId: req.user.id })) });
}));
viewsRouter.patch("/:id", validate(viewBody.partial().omit({ resource: true })), wrap(async (req, res) => {
  const v = await SavedView.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: req.body }, { returnDocument: "after" }).lean();
  if (!v) throw new NotFoundError("View not found");
  res.json({ data: withId(v) });
}));
viewsRouter.delete("/:id", wrap(async (req, res) => { if (!(await SavedView.findOneAndDelete({ _id: req.params.id, userId: req.user.id }))) throw new NotFoundError("View not found"); res.status(204).end(); }));

// ===================== custom fields and tags =====================
export const fieldsRouter = Router();
fieldsRouter.use(requireAuth);
const fieldBody = z.object({ entity: z.enum(["contact", "company", "deal"]).default("contact"), key: z.string().regex(/^[A-Za-z0-9_ -]{1,64}$/, "Letters, numbers, space, - and _ only"), label: z.string().trim().min(1).max(80), type: z.enum(["text", "number", "date", "boolean", "select", "multiselect"]).default("text"), options: z.array(z.string().trim().min(1).max(60)).max(50).default([]) }).strict()
  .refine((f) => !["select", "multiselect"].includes(f.type) || f.options.length, { message: "Give at least one option", path: ["options"] });
fieldsRouter.get("/", wrap(async (req, res) => res.json({ data: (await CustomFieldDef.find().sort({ label: 1 }).lean()).map(withId) })));
fieldsRouter.post("/", requirePermission("settings", "manage"), validate(fieldBody), wrap(async (req, res) => {
  try { res.status(201).json({ data: withId(await CustomFieldDef.create(req.body)) }); } catch (e) { if (e.code === 11000) throw new ConflictError("A field with this key already exists"); throw e; }
}));
fieldsRouter.patch("/:id", requirePermission("settings", "manage"), validate(z.object({ label: z.string().trim().min(1).max(80), options: z.array(z.string().trim().min(1).max(60)).max(50) }).partial().strict()), wrap(async (req, res) => {
  const f = await CustomFieldDef.findOneAndUpdate({ _id: req.params.id }, { $set: req.body }, { returnDocument: "after" }).lean();
  if (!f) throw new NotFoundError("Field not found");
  res.json({ data: withId(f) });
}));
// Deleting a definition never deletes data: contacts keep their values.
fieldsRouter.delete("/:id", requirePermission("settings", "manage"), wrap(async (req, res) => { if (!(await CustomFieldDef.findOneAndDelete({ _id: req.params.id }))) throw new NotFoundError("Field not found"); res.status(204).end(); }));

export const tagsRouter = Router();
tagsRouter.use(requireAuth);
tagsRouter.get("/", wrap(async (req, res) => res.json({ data: (await Contact.aggregate([{ $match: { mergedInto: null } }, { $unwind: "$tags" }, { $group: { _id: "$tags", contacts: { $sum: 1 } } }, { $sort: { contacts: -1, _id: 1 } }, { $limit: 500 }])).map((t) => ({ tag: t._id, contacts: t.contacts })) })));
const tagName = z.string().trim().min(1).max(50);
// Rename or merge: every contact with `from` gets `to` instead (merging when `to` exists already).
tagsRouter.post("/rename", requirePermission("settings", "manage"), validate(z.object({ from: tagName, to: tagName }).strict().refine((b) => b.from !== b.to, "Names are the same")), wrap(async (req, res) => {
  const { from, to } = req.body;
  await Contact.updateMany({ tags: from }, { $addToSet: { tags: to } });
  const r = await Contact.updateMany({ tags: from }, { $pull: { tags: from } });
  await audit(req, "tags", null, "update", { from, to, contacts: r.modifiedCount });
  res.json({ data: { contacts: r.modifiedCount } });
}));
tagsRouter.delete("/:tag", requirePermission("settings", "manage"), wrap(async (req, res) => {
  const r = await Contact.updateMany({ tags: req.params.tag }, { $pull: { tags: req.params.tag } });
  await audit(req, "tags", null, "delete", { tag: req.params.tag, contacts: r.modifiedCount });
  res.json({ data: { contacts: r.modifiedCount } });
}));

// ===================== team =====================
export const teamRouter = Router();
teamRouter.use(requireAuth);
const presentUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role, active: u.active, pending: !!u.inviteExpiresAt && !u.active, createdAt: u.createdAt });
teamRouter.get("/", requirePermission("team", "read"), wrap(async (req, res) => res.json({ data: (await User.find().sort({ name: 1 }).lean()).map(presentUser) })));
// Lightweight list for owner pickers: any signed-in user, names only.
teamRouter.get("/members", wrap(async (req, res) => res.json({ data: (await User.find({ active: true }).sort({ name: 1 }).select("name role").lean()).map((u) => ({ id: String(u._id), name: u.name, role: u.role })) })));

const canAssign = (actor, role) => actor.role === "owner" || (actor.role === "admin" && role !== "owner");
teamRouter.post("/invite", requirePermission("team", "manage"), validate(z.object({ email: z.string().trim().toLowerCase().email().max(254), name: z.string().trim().min(1).max(80), role: z.enum(ROLES).default("agent") }).strict()), wrap(async (req, res) => {
  if (!canAssign(req.user, req.body.role)) throw new ForbiddenError("You cannot grant that role");
  const token = crypto.randomBytes(32).toString("base64url");
  let u;
  try { u = await User.create({ ...req.body, active: false, inviteTokenHash: sha256(token), inviteExpiresAt: new Date(Date.now() + 7 * 86400000), invitedBy: req.user.id }); }
  catch (e) { if (e.code === 11000) throw new ConflictError("This email is already on the team"); throw e; }
  await audit(req, "users", u._id, "create", { email: u.email, role: u.role, invited: true });
  // The link is shown once to the inviter to pass on. The token itself is stored only as a hash.
  res.status(201).set("Cache-Control", "no-store").json({ data: presentUser(u), inviteUrl: `${env.clientUrl}/accept-invite?token=${token}`, expiresAt: u.inviteExpiresAt });
}));
teamRouter.post("/:id/reinvite", requirePermission("team", "manage"), wrap(async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, active: false, inviteExpiresAt: { $ne: null } });
  if (!u) throw new NotFoundError("No pending invite for this user");
  const token = crypto.randomBytes(32).toString("base64url");
  await User.updateOne({ _id: u._id }, { $set: { inviteTokenHash: sha256(token), inviteExpiresAt: new Date(Date.now() + 7 * 86400000) } });
  res.set("Cache-Control", "no-store").json({ inviteUrl: `${env.clientUrl}/accept-invite?token=${token}` });
}));
teamRouter.patch("/:id", requirePermission("team", "manage"), validate(z.object({ role: z.enum(ROLES), active: z.boolean(), name: z.string().trim().min(1).max(80) }).partial().strict()), wrap(async (req, res) => {
  const u = await User.findById(req.params.id).lean();
  if (!u) throw new NotFoundError("User not found");
  const { role, active } = req.body;
  if (String(u._id) === req.user.id && (role || active === false)) throw new BadRequestError("You cannot change your own role or deactivate yourself");
  if ((role && !canAssign(req.user, role)) || (u.role === "owner" && req.user.role !== "owner")) throw new ForbiddenError("You cannot change this user");
  if (u.role === "owner" && ((role && role !== "owner") || active === false) && (await User.countDocuments({ role: "owner", active: true })) < 2) throw new BadRequestError("The workspace needs at least one owner");
  const after = await User.findOneAndUpdate({ _id: u._id }, { $set: req.body }, { returnDocument: "after" }).lean();
  if (role || active === false) disconnectUser(currentTenantId(), String(u._id)); // sockets are checked at connect time only
  await audit(req, "users", u._id, "update", { role: after.role, active: after.active }, { role: u.role, active: u.active });
  res.json({ data: presentUser(after) });
}));

// ===================== workspace settings and danger zone =====================
export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);
const presentTenant = (t) => ({ id: String(t._id), name: t.name, slug: t.slug, branding: t.branding ?? {}, retentionDays: t.retentionDays, cartAbandonMinutes: t.settings?.cartAbandonMinutes ?? 60, aiEnabled: !!t.settings?.aiEnabled });
workspaceRouter.get("/", wrap(async (req, res) => res.json({ data: presentTenant(await Tenant.findById(currentTenantId()).lean()) })));
workspaceRouter.patch("/", requirePermission("settings", "manage"), validate(z.object({
  name: z.string().trim().min(2).max(80), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), logoUrl: z.string().url().max(500).refine((u) => /^https:\/\//.test(u), "Use an https URL").or(z.literal("")),
  retentionDays: z.number().int().min(30).max(3650), cartAbandonMinutes: z.number().int().min(5).max(10080),
}).partial().strict()), wrap(async (req, res) => {
  const { name, accent, logoUrl, retentionDays, cartAbandonMinutes } = req.body;
  const set = { ...(name && { name }), ...(accent && { "branding.accent": accent }), ...(logoUrl !== undefined && { "branding.logoUrl": logoUrl }), ...(retentionDays && { retentionDays }), ...(cartAbandonMinutes && { "settings.cartAbandonMinutes": cartAbandonMinutes }) };
  const t = await Tenant.findOneAndUpdate({ _id: currentTenantId() }, { $set: set }, { returnDocument: "after" }).lean();
  await audit(req, "settings", null, "update", req.body);
  res.json({ data: presentTenant(t) });
}));

/** Models that hold tenant data (everything with a tenantId path), minus secrets, for export and deletion. */
const tenantModels = () => mongoose.modelNames().map((n) => mongoose.model(n)).filter((m) => m.schema.path("tenantId") && m.modelName !== "Tenant");
const SECRET_FIELDS = ["passwordHash", "keyHash", "inviteTokenHash", "secret", "smtp", "pass", "password", "secretEnc"];
const strip = (v) => (Array.isArray(v) ? v.map(strip) : v && typeof v === "object" && !(v instanceof Date) && !(v._bsontype) ? Object.fromEntries(Object.entries(v).filter(([k]) => !SECRET_FIELDS.includes(k)).map(([k, x]) => [k, strip(x)])) : v);

// All workspace data as one JSON file (streamed per collection). Owner only; passwords, key hashes and secrets are left out.
workspaceRouter.get("/export", requirePermission("settings", "manage"), wrap(async (req, res) => {
  if (req.user.role !== "owner") throw new ForbiddenError("Only an owner can export the workspace");
  const tid = currentTenantId();
  res.set({ "Content-Type": "application/json", "Content-Disposition": `attachment; filename="orla-workspace-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "no-store" });
  res.write(`{"exportedAt":${JSON.stringify(new Date())},"workspace":${JSON.stringify(presentTenant(await Tenant.findById(tid).lean()))},"data":{`);
  let first = true;
  for (const M of tenantModels()) {
    if (M.modelName === "Job" || M.modelName === "ApiRequestLog") continue;
    res.write(`${first ? "" : ","}${JSON.stringify(M.modelName)}:[`); first = false;
    let n = 0;
    for await (const d of M.find({ tenantId: tid }).setOptions({ skipTenant: true }).lean().cursor()) { res.write(`${n++ ? "," : ""}${JSON.stringify(strip(d))}`); }
    res.write("]");
  }
  res.end("}}");
  await audit(req, "settings", null, "export", { workspace: true });
}));

// Permanently deletes everything. Owner, password and typing the workspace slug are all required.
workspaceRouter.delete("/", requirePermission("settings", "manage"), validate(z.object({ confirm: z.string().max(100), password: z.string().min(1).max(200) }).strict()), wrap(async (req, res) => {
  if (req.user.role !== "owner") throw new ForbiddenError("Only an owner can delete the workspace");
  const tid = currentTenantId();
  const t = await Tenant.findById(tid).lean();
  const me = await User.findById(req.user.id).select("+passwordHash").lean();
  if (req.body.confirm !== t.slug) throw new BadRequestError(`Type the workspace slug (${t.slug}) to confirm`);
  if (!me?.passwordHash || !(await bcrypt.compare(req.body.password, me.passwordHash))) throw new UnauthorizedError("Wrong password");
  await audit(req, "settings", null, "delete", { workspace: t.slug });
  for (const u of await User.find().select("_id").lean()) disconnectUser(tid, String(u._id));
  const counts = {};
  for (const M of tenantModels()) counts[M.modelName] = (await M.deleteMany({ tenantId: tid }).setOptions({ skipTenant: true })).deletedCount;
  await Tenant.deleteOne({ _id: tid });
  res.clearCookie(COOKIE).json({ data: { deleted: true, counts } });
}));

// ===================== developers page =====================
export const developersRouter = Router();
developersRouter.use(requireAuth, requirePermission("settings", "manage"));
developersRouter.get("/requests", validate(z.object({ keyId: oid.optional(), limit: z.coerce.number().int().min(1).max(100).default(50), cursor: z.string().max(200).optional(), status: z.enum(["ok", "error"]).optional() }).strict(), "query"), wrap(async (req, res) => {
  const f = { ...(req.query.keyId && { keyId: req.query.keyId }), ...(req.query.status === "ok" && { status: { $lt: 400 } }), ...(req.query.status === "error" && { status: { $gte: 400 } }) };
  const { items, nextCursor } = await paginate(ApiRequestLog, { filter: f, limit: req.query.limit, cursor: req.query.cursor, sortField: "at" });
  res.json({ data: items.map(withId), nextCursor });
}));
// "Test connection": paste a key, learn whether it is valid for THIS workspace and what it may do. The key is never stored or logged.
developersRouter.post("/test-connection", validate(z.object({ apiKey: z.string().trim().max(200) }).strict()), wrap(async (req, res) => {
  const m = KEY_RE.exec(req.body.apiKey);
  const key = m && (await ApiKey.findOne({ prefix: `orla_${m[1]}_${m[2]}` }).select("+keyHash").lean());
  const ok = !!key && hashesEqual(key.keyHash, sha256(req.body.apiKey)) && !key.revokedAt && !(key.expiresAt && key.expiresAt <= new Date());
  res.json({ data: ok ? { valid: true, name: key.name, kind: key.kind, scopes: key.scopes, expiresAt: key.expiresAt ?? null, lastUsedAt: key.lastUsedAt ?? null } : { valid: false, reason: "Not a valid, active key of this workspace" } });
}));
developersRouter.get("/audit", validate(z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: z.string().max(200).optional(), entity: z.string().max(40).optional() }).strict(), "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await paginate(AuditLog, { filter: req.query.entity ? { entity: req.query.entity } : {}, limit: req.query.limit, cursor: req.query.cursor });
  res.json({ data: items.map(withId), nextCursor });
}));
void ctx;
