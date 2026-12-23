import bcrypt from "bcryptjs";
import { Tenant } from "../tenants/tenant.model.js";
import { User } from "../users/user.model.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { ConflictError, UnauthorizedError } from "../../utils/errors.js";
import { createDefaultPipeline } from "../deals/pipeline.service.js";

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workspace";

/** Creates a tenant plus its owner user. */
export async function register({ workspace, name, email, password }) {
  let slug = slugify(workspace);
  if (await Tenant.exists({ slug })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  const tenant = await Tenant.create({ name: workspace, slug });
  const passwordHash = await bcrypt.hash(password, 11);
  try {
    const user = await runWithTenant(tenant._id, async () => {
      const u = await User.create({ name, email, passwordHash, role: "owner" });
      await createDefaultPipeline();
      return u;
    });
    return { tenant, user };
  } catch (e) {
    await Tenant.deleteOne({ _id: tenant._id });
    if (e.code === 11000) throw new ConflictError("Email already registered");
    throw e;
  }
}

/** Email + password across tenants (first tenant whose password matches). Constant-ish time on miss. */
export async function login({ email, password }) {
  const users = await User.find({ email: email.toLowerCase(), active: true }).select("+passwordHash").setOptions({ skipTenant: true });
  let match = null;
  for (const u of users) if (u.passwordHash && (await bcrypt.compare(password, u.passwordHash))) { match = u; break; }
  if (!users.length) await bcrypt.compare(password, "$2a$11$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali");
  if (!match) throw new UnauthorizedError("Invalid email or password");
  return match;
}
