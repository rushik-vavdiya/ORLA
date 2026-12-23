import { Router } from "express";
import { apiKeyAuth } from "../../middlewares/apiKeyAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { upsertContactSchema, patchContactSchema, listContactsQuery, addTagsSchema } from "./contact.validation.js";
import { upsertContact, listContacts, getContact, updateContact, deleteContact, addTags } from "./contact.service.js";
import { presentContact } from "./contact.present.js";

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const ctx = (req) => ({ actor: req.actor, requestId: req.id, ip: req.ip, source: "api" });

router.post("/contacts/upsert", apiKeyAuth(["contacts:upsert", "contacts:write"]), validate(upsertContactSchema), wrap(async (req, res) => {
  const { contact, created } = await upsertContact(req.body, ctx(req));
  res.status(created ? 201 : 200).json({ data: presentContact(contact), created });
}));

router.get("/contacts", apiKeyAuth("contacts:read"), validate(listContactsQuery, "query"), wrap(async (req, res) => {
  const { items, nextCursor } = await listContacts(req.query);
  res.json({ data: items.map((c) => presentContact(c, req.query.fields)), nextCursor });
}));

router.get("/contacts/:id", apiKeyAuth("contacts:read"), wrap(async (req, res) => res.json({ data: presentContact(await getContact(req.params.id)) })));
router.patch("/contacts/:id", apiKeyAuth("contacts:write"), validate(patchContactSchema), wrap(async (req, res) =>
  res.json({ data: presentContact(await updateContact(req.params.id, req.body, ctx(req))) })));
router.delete("/contacts/:id", apiKeyAuth("contacts:delete"), wrap(async (req, res) => { await deleteContact(req.params.id, ctx(req)); res.status(204).end(); }));

router.post("/tags", apiKeyAuth("tags:write"), validate(addTagsSchema), wrap(async (req, res) =>
  res.json({ data: presentContact(await addTags(req.body.contact, req.body.tags, ctx(req))) })));

export default router;
