import { Router } from "express";
import { requireAuth } from "../auth/user.auth.js";
import { requirePermission } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { createKeySchema, rotateSchema } from "./apiKey.validation.js";
import { createKey, listKeys, revokeKey, rotateKey } from "./apiKey.service.js";
import { SCOPES, PUBLISHABLE_SCOPES } from "./scopes.js";

const router = Router();
router.use(requireAuth, requirePermission("settings", "manage"));

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get("/scopes", (req, res) => res.json({ data: { scopes: SCOPES, publishable: PUBLISHABLE_SCOPES } }));
router.get("/", wrap(async (req, res) => res.json({ data: await listKeys() })));
// The full key appears in this response only. It is never stored or retrievable again.
router.post("/", validate(createKeySchema), wrap(async (req, res) => {
  const { key, record } = await createKey(req.user, req.body, req.id);
  res.status(201).set("Cache-Control", "no-store").json({ data: record, key });
}));
router.post("/:id/rotate", validate(rotateSchema), wrap(async (req, res) => {
  const out = await rotateKey(req.user, req.params.id, req.body.graceMinutes, req.id);
  res.status(201).set("Cache-Control", "no-store").json({ data: out.record, key: out.key, oldKeyExpiresAt: out.oldExpiresAt });
}));
router.post("/:id/revoke", wrap(async (req, res) => res.json({ data: await revokeKey(req.user, req.params.id, req.id) })));

export default router;
