import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { automationSchema, patchAutomationSchema, runsQuery, manualRunSchema } from "./automation.validation.js";
import { Automation, AutomationRun } from "./automation.models.js";
import { TRIGGERS } from "./triggers.js";
import { PRESETS } from "./presets.js";
import { startRun, cancelRun } from "./automation.engine.js";
import { compileFilter } from "../segments/segment.query.js";
import { recordAudit } from "../audit/audit.service.js";
import { paginate } from "../../utils/pagination.js";
import { NotFoundError } from "../../utils/errors.js";
import { randomUUID } from "node:crypto";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id });
const view = ({ _id, tenantId, rrCursor, ...a }) => ({ id: String(_id), ...a }); // eslint-disable-line no-unused-vars
const read = requirePermission("automations", "read");
const write = requirePermission("automations", "send"); // automations can send email at scale: manager and above

const get = async (id) => { const a = await Automation.findById(id).lean(); if (!a) throw new NotFoundError("Automation not found"); return a; };
const checkFilters = (a) => { if (a.conditions) compileFilter(a.conditions); for (const s of a.steps ?? []) if (s.kind === "condition") compileFilter(s.rules); };

router.get("/meta", read, (req, res) => res.json({ data: {
  triggers: Object.entries(TRIGGERS).map(([type, t]) => ({ type, label: t.label })),
  actions: ["send_email", "create_task", "change_stage", "add_tag", "remove_tag", "update_field", "assign_owner", "call_webhook", "notify"], steps: ["action", "delay", "condition"],
} }));
router.get("/presets", read, (req, res) => res.json({ data: Object.entries(PRESETS).map(([key, p]) => ({ key, name: p.name, description: p.description, trigger: p.trigger.type })) }));
router.post("/presets/:key", write, wrap(async (req, res) => {
  const p = PRESETS[req.params.key];
  if (!p) throw new NotFoundError("Unknown preset");
  const a = await Automation.create({ ...p, active: false, preset: req.params.key, createdBy: req.user.id });
  await recordAudit({ actor: req.actor, entity: "automations", entityId: a._id, action: "create", after: { name: a.name, preset: req.params.key }, requestId: req.id });
  res.status(201).json({ data: view(a.toObject()) });
}));

router.get("/runs/:runId", read, wrap(async (req, res) => { const r = await AutomationRun.findById(req.params.runId).lean(); if (!r) throw new NotFoundError("Run not found"); res.json({ data: view(r) }); }));
router.post("/runs/:runId/cancel", write, wrap(async (req, res) => res.json({ data: view(await cancelRun(req.params.runId)) })));

router.get("/", read, wrap(async (req, res) => {
  const [list, counts] = await Promise.all([Automation.find().sort({ createdAt: -1 }).lean(), AutomationRun.aggregate([{ $group: { _id: { a: "$automationId", s: "$status" }, n: { $sum: 1 } } }])]);
  const by = {};
  for (const c of counts) (by[c._id.a] ??= {})[c._id.s] = c.n;
  res.json({ data: list.map((a) => ({ ...view(a), runs: by[a._id] ?? {} })) });
}));
router.post("/", write, validate(automationSchema), wrap(async (req, res) => {
  checkFilters(req.body);
  const a = await Automation.create({ ...req.body, createdBy: req.user.id });
  await recordAudit({ actor: req.actor, entity: "automations", entityId: a._id, action: "create", after: { name: a.name, active: a.active }, requestId: req.id });
  res.status(201).json({ data: view(a.toObject()) });
}));
router.get("/:id", read, wrap(async (req, res) => res.json({ data: view(await get(req.params.id)) })));
router.patch("/:id", write, validate(patchAutomationSchema), wrap(async (req, res) => {
  checkFilters(req.body);
  const before = await get(req.params.id);
  const { conditions, ...rest } = req.body;
  const update = { $set: rest, ...(conditions === null && { $unset: { conditions: "" } }) };
  if (conditions) update.$set.conditions = conditions;
  const after = await Automation.findOneAndUpdate({ _id: req.params.id }, update, { returnDocument: "after" }).lean();
  await recordAudit({ actor: req.actor, entity: "automations", entityId: req.params.id, action: "update", before, after, requestId: req.id });
  res.json({ data: view(after) });
}));
router.delete("/:id", write, wrap(async (req, res) => {
  const before = await get(req.params.id);
  await Automation.deleteOne({ _id: req.params.id });
  await AutomationRun.updateMany({ automationId: req.params.id, status: { $in: ["running", "waiting"] } }, { $set: { status: "stopped", reason: "Automation deleted", finishedAt: new Date() } });
  await recordAudit({ actor: req.actor, entity: "automations", entityId: req.params.id, action: "delete", before: { name: before.name }, requestId: req.id });
  res.status(204).end();
}));
// "Run on a contact": starts a run now, ignoring the trigger and conditions (builder test button)
router.post("/:id/run", write, validate(manualRunSchema), wrap(async (req, res) => {
  const a = await get(req.params.id);
  if (!a.active) throw Object.assign(new NotFoundError("Turn the automation on before running it"), { status: 409, code: "conflict" });
  const run = await startRun(a, { contactId: req.body.contactId, eventName: "manual", eventId: randomUUID(), manual: true });
  if (!run) throw new NotFoundError("Contact not found");
  res.status(202).json({ data: view(run.toObject()) });
}));
router.get("/:id/runs", read, validate(runsQuery, "query"), wrap(async (req, res) => {
  const { status, contactId, limit, cursor } = req.query;
  const { items, nextCursor } = await paginate(AutomationRun, { filter: { automationId: req.params.id, ...(status && { status }), ...(contactId && { contactId }) }, limit, cursor });
  res.json({ data: items.map(({ log, ...r }) => ({ ...view(r), steps: log?.length ?? 0 })), nextCursor });
}));

export default router;
