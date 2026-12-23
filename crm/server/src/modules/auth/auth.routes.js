import { Router } from "express";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { validate } from "../../middlewares/validate.middleware.js";
import { register, login } from "./auth.service.js";
import { COOKIE, requireAuth, sessionCookieOptions, signSession } from "./user.auth.js";
import bcrypt from "bcryptjs";
import { User } from "../users/user.model.js";
import { sha256 } from "../apikeys/apiKey.service.js";
import { UnauthorizedError } from "../../utils/errors.js";
import { Tenant } from "../tenants/tenant.model.js";

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: { code: "rate_limited", message: "Too many attempts", details: null, requestId: req.id } }) });

const credentials = {
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
};
const registerSchema = z.object({ workspace: z.string().trim().min(2).max(80), name: z.string().trim().min(1).max(80), ...credentials });
const loginSchema = z.object(credentials);

const present = (u, tenant) => ({ id: String(u._id ?? u.id), name: u.name, email: u.email, role: u.role, tenant: { id: String(tenant._id), name: tenant.name, slug: tenant.slug } });

router.post("/register", limiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { tenant, user } = await register(req.body);
    res.cookie(COOKIE, signSession(user), sessionCookieOptions).status(201).json({ data: present(user, tenant) });
  } catch (e) { next(e); }
});

// Invited teammate sets a password. The token is the credential; only its hash is stored.
router.post("/accept-invite", limiter, validate(z.object({ token: z.string().min(20).max(100), password: credentials.password, name: z.string().trim().min(1).max(80).optional() }).strict()), async (req, res, next) => {
  try {
    const u = await User.findOne({ inviteTokenHash: sha256(req.body.token), active: false, inviteExpiresAt: { $gt: new Date() } }).setOptions({ skipTenant: true });
    if (!u) throw new UnauthorizedError("This invitation is invalid or has expired");
    const tenant = await Tenant.findById(u.tenantId);
    await User.updateOne({ _id: u._id }, { $set: { passwordHash: await bcrypt.hash(req.body.password, 11), active: true, ...(req.body.name && { name: req.body.name }) }, $unset: { inviteTokenHash: "", inviteExpiresAt: "" } }).setOptions({ skipTenant: true });
    res.cookie(COOKIE, signSession(u), sessionCookieOptions).json({ data: present(u, tenant) });
  } catch (e) { next(e); }
});

router.post("/login", limiter, validate(loginSchema), async (req, res, next) => {
  try {
    const user = await login(req.body);
    const tenant = await Tenant.findById(user.tenantId);
    res.cookie(COOKIE, signSession(user), sessionCookieOptions).json({ data: present(user, tenant) });
  } catch (e) { next(e); }
});

router.post("/logout", (req, res) => res.clearCookie(COOKIE, { ...sessionCookieOptions, maxAge: undefined }).status(204).end());

router.get("/me", requireAuth, async (req, res, next) => {
  try { res.json({ data: present(req.user, await Tenant.findById(req.user.tenantId)) }); } catch (e) { next(e); }
});

export default router;
