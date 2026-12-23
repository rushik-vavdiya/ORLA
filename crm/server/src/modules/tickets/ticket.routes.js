import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { createTicketSchema, patchTicketSchema, replySchema, ticketsQuery, cannedSchema, patchCannedSchema } from "./ticket.validation.js";
import { CannedReply } from "./ticket.models.js";
import { NotFoundError } from "../../utils/errors.js";
import * as svc from "./ticket.service.js";

const router = Router();
router.use(requireAuth);
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "ui" });
// Agents work their own tickets and the unassigned queue; everyone else sees all.
const scope = (req) => (req.user.role === "agent" ? { $or: [{ assigneeId: req.user.id }, { assigneeId: null }] } : {});
const withId = ({ _id, tenantId, ...o }) => ({ id: String(_id), ...o }); // eslint-disable-line no-unused-vars
const read = requirePermission("tickets", "read"), write = requirePermission("tickets", "write");

router.get("/counts", read, wrap(async (req, res) => res.json({ data: await svc.counts(scope(req)) })));

// Canned replies (static paths first)
router.get("/canned", read, wrap(async (req, res) => res.json({ data: (await CannedReply.find().sort({ title: 1 }).lean()).map(withId) })));
router.post("/canned", write, validate(cannedSchema), wrap(async (req, res) => res.status(201).json({ data: withId((await CannedReply.create(req.body)).toObject()) })));
router.patch("/canned/:id", write, validate(patchCannedSchema), wrap(async (req, res) => {
  const c = await CannedReply.findOneAndUpdate({ _id: req.params.id }, { $set: req.body }, { returnDocument: "after" }).lean();
  if (!c) throw new NotFoundError("Canned reply not found");
  res.json({ data: withId(c) });
}));
router.delete("/canned/:id", write, wrap(async (req, res) => { if (!(await CannedReply.findOneAndDelete({ _id: req.params.id }))) throw new NotFoundError("Canned reply not found"); res.status(204).end(); }));

router.get("/", read, validate(ticketsQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await svc.listTickets(req.query, req.user, scope(req));
  res.json({ data: items.map(svc.presentTicket), nextCursor });
}));
router.post("/", write, validate(createTicketSchema), wrap(async (req, res) => res.status(201).json({ data: svc.presentTicket((await svc.createTicket(req.body, ctx(req))).ticket) })));
router.get("/:id", read, wrap(async (req, res) => {
  const t = await svc.getTicket(req.params.id, scope(req));
  res.json({ data: { ...svc.presentTicket(t), messages: (await svc.messages(t._id)).map(withId) } });
}));
router.patch("/:id", write, validate(patchTicketSchema), wrap(async (req, res) => res.json({ data: svc.presentTicket(await svc.updateTicket(req.params.id, req.body, ctx(req), scope(req))) })));
router.post("/:id/reply", write, validate(replySchema), wrap(async (req, res) => {
  const out = await svc.reply(req.params.id, req.body, req.user, ctx(req), scope(req));
  res.status(201).json({ data: { message: withId(out.message), ticket: svc.presentTicket(out.ticket) } });
}));

export default router;
