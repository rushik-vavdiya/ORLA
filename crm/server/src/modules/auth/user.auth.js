import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { User } from "../users/user.model.js";
import { UnauthorizedError, ForbiddenError } from "../../utils/errors.js";

export const COOKIE = "orla_crm_session";
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

export const signSession = (user) =>
  jwt.sign({ sub: String(user._id), tid: String(user.tenantId) }, env.jwtSecret, { expiresIn: "7d" });

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: env.crossSite ? "none" : "lax",
  secure: env.crossSite || env.nodeEnv === "production",
  maxAge: 7 * 24 * 3600 * 1000,
  path: "/",
};

/**
 * UI authentication: session cookie (httpOnly, SameSite=Lax) or Bearer JWT.
 * Cookie-authenticated writes must come from the CRM's own origin (CSRF defence in depth).
 */
export async function requireAuth(req, res, next) {
  try {
    const bearer = req.get("authorization")?.startsWith("Bearer ") ? req.get("authorization").slice(7) : null;
    const token = bearer || req.cookies?.[COOKIE];
    if (!token) throw new UnauthorizedError();
    if (!bearer && !SAFE.has(req.method)) {
      const origin = req.get("origin");
      if (!origin || origin !== env.clientUrl) throw new ForbiddenError("Cross-origin request blocked");
    }
    let payload;
    try { payload = jwt.verify(token, env.jwtSecret); } catch { throw new UnauthorizedError(); }
    runWithTenant(payload.tid, async () => {
      const u = await User.findById(payload.sub).lean();
      if (!u || !u.active) throw new UnauthorizedError();
      req.user = { id: String(u._id), name: u.name, email: u.email, role: u.role, tenantId: String(u.tenantId) };
      req.actor = { id: req.user.id, name: u.name, kind: "user" };
      await new Promise((resolve) => { res.on("close", resolve); next(); });
    }).catch(next);
  } catch (e) { next(e); }
}
