import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { createCrudService } from "../crud.service.js";
import { Company } from "./company.model.js";
import { customFieldsSchema } from "../contacts/contact.validation.js";

const router = Router();
router.use(requireAuth);
const svc = createCrudService(Company, "companies");
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

const fields = {
  name: z.string().trim().min(1).max(200), domain: z.string().trim().toLowerCase().max(200), industry: z.string().max(100), size: z.string().max(40),
  ownerId: z.string().regex(/^[a-f0-9]{24}$/i), tags: z.array(z.string().max(50)).max(50), customFields: customFieldsSchema, externalId: z.string().max(128),
};
const create = z.object({ ...fields }).partial({ domain: true, industry: true, size: true, ownerId: true, tags: true, customFields: true, externalId: true }).strict();
const patch = z.object(fields).partial().strict();
const present = ({ _id, tenantId, ...c }) => ({ id: String(_id), ...c }); // eslint-disable-line no-unused-vars

router.get("/", wrap(async (req, res) => res.json({ data: (await svc.list(req.user, {}, { limit: Number(req.query.limit) || 50 })).map(present) })));
router.post("/", validate(create), wrap(async (req, res) => res.status(201).json({ data: present(await svc.create(req.user, { ownerId: req.user.id, ...req.body }, req.id)) })));
router.get("/:id", wrap(async (req, res) => res.json({ data: present(await svc.get(req.user, req.params.id)) })));
router.patch("/:id", validate(patch), wrap(async (req, res) => res.json({ data: present(await svc.update(req.user, req.params.id, req.body, req.id)) })));
router.delete("/:id", wrap(async (req, res) => { await svc.remove(req.user, req.params.id, req.id); res.status(204).end(); }));

export default router;
