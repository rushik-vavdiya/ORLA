import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../auth/user.auth.js";
import { can, scopeFilter } from "../rbac/rbac.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { Contact } from "../contacts/contact.model.js";
import { Company } from "../companies/company.model.js";
import { Deal } from "../deals/deal.model.js";
import { Ticket } from "../tickets/ticket.models.js";

const router = Router();
router.use(requireAuth);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Cmd+K search across records the user may read, scoped like the lists are (agents see their own).
 * Prefix matches on indexed-ish fields, five hits per kind, so it stays fast as data grows.
 */
router.get("/", validate(z.object({ q: z.string().trim().min(1).max(80) }).strict(), "query"), async (req, res, next) => {
  try {
    const { q } = req.query, user = req.user;
    const re = { $regex: `^${escapeRe(q)}`, $options: "i" };
    const anywhere = { $regex: escapeRe(q), $options: "i" };
    const parts = q.split(/\s+/).filter(Boolean);
    const jobs = {};
    if (can(user.role, "contacts", "read")) {
      const name = parts.length > 1 ? { firstName: { $regex: `^${escapeRe(parts[0])}`, $options: "i" }, lastName: { $regex: `^${escapeRe(parts.slice(1).join(" "))}`, $options: "i" } } : null;
      jobs.contacts = Contact.find({ mergedInto: null, ...scopeFilter(user, "contacts"), $or: [{ email: re }, { firstName: re }, { lastName: re }, { phone: re }, ...(name ? [name] : [])] }).sort({ lastActivityAt: -1 }).limit(5).select("firstName lastName email").lean()
        .then((r) => r.map((c) => ({ id: String(c._id), title: [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email, subtitle: c.email, url: `/contacts/${c._id}` })));
    }
    if (can(user.role, "companies", "read")) jobs.companies = Company.find({ name: re }).limit(5).select("name domain").lean().then((r) => r.map((c) => ({ id: String(c._id), title: c.name, subtitle: c.domain, url: `/companies/${c._id}` })));
    if (can(user.role, "deals", "read")) jobs.deals = Deal.find({ ...scopeFilter(user, "deals"), title: anywhere }).sort({ updatedAt: -1 }).limit(5).select("title value status").lean().then((r) => r.map((d) => ({ id: String(d._id), title: d.title, subtitle: `${d.status} · ${d.value}`, url: `/deals/${d._id}` })));
    if (can(user.role, "tickets", "read")) {
      const num = /^#?(\d{1,9})$/.exec(q);
      jobs.tickets = Ticket.find({ ...(user.role === "agent" && { $or: [{ assigneeId: user.id }, { assigneeId: null }] }), $and: [{ $or: [{ subject: anywhere }, ...(num ? [{ number: Number(num[1]) }] : [])] }] }).sort({ createdAt: -1 }).limit(5).select("subject number status").lean()
        .then((r) => r.map((t) => ({ id: String(t._id), title: `#${t.number} ${t.subject}`, subtitle: t.status, url: `/tickets/${t._id}` })));
    }
    const keys = Object.keys(jobs);
    const done = await Promise.all(Object.values(jobs));
    res.json({ data: Object.fromEntries(keys.map((k, i) => [k, done[i]])) });
  } catch (e) { next(e); }
});

export default router;
