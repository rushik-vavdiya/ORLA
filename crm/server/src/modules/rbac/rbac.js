import { ForbiddenError } from "../../utils/errors.js";

export const ROLES = ["owner", "admin", "manager", "agent", "viewer"];
const ALL = ["read", "write", "delete", "export"];

/** permission matrix: role -> resource -> { actions, scope } where scope is own | team | all */
const MATRIX = {
  owner: { "*": { actions: [...ALL, "manage", "send"], scope: "all" } },
  admin: { "*": { actions: [...ALL, "manage", "send"], scope: "all" } },
  manager: {
    "*": { actions: ["read", "write", "delete", "export", "send"], scope: "team" },
    settings: { actions: ["read"], scope: "all" },
    team: { actions: ["read"], scope: "all" },
  },
  agent: {
    "*": { actions: ["read", "write"], scope: "own" },
    settings: { actions: [], scope: "own" },
    team: { actions: [], scope: "own" },
  },
  viewer: { "*": { actions: ["read"], scope: "all" }, settings: { actions: [], scope: "own" }, team: { actions: [], scope: "own" } },
};

/** Fields hidden per role and resource (field-level rules). */
const HIDDEN_FIELDS = {
  viewer: { contacts: ["phone", "consent"] },
  agent: { contacts: ["consent.ip"] },
};

const rule = (role, resource) => MATRIX[role]?.[resource] ?? MATRIX[role]?.["*"] ?? { actions: [], scope: "own" };

/** @returns {boolean} true when role may run action on resource */
export const can = (role, resource, action) => rule(role, resource).actions.includes(action);

export function assertCan(user, resource, action) {
  if (!user || !can(user.role, resource, action)) throw new ForbiddenError();
}

/**
 * Record-level filter for the user. all -> {}, team -> owners in the same team,
 * own -> only records owned by the user.
 * @param {{id:string, role:string, teamUserIds?:string[]}} user
 */
export function scopeFilter(user, resource, ownerField = "ownerId") {
  const { scope } = rule(user.role, resource);
  if (scope === "all") return {};
  if (scope === "team") return { [ownerField]: { $in: [user.id, ...(user.teamUserIds || [])] } };
  return { [ownerField]: user.id };
}

/** Removes fields the role may not see. Works on plain objects (use .lean()). */
export function filterFields(user, resource, doc) {
  const hidden = HIDDEN_FIELDS[user.role]?.[resource];
  if (!hidden || !doc) return doc;
  const out = structuredClone(doc);
  for (const path of hidden) {
    const parts = path.split(".");
    let node = out;
    for (let i = 0; i < parts.length - 1 && node; i++) node = node[parts[i]];
    if (node) delete node[parts.at(-1)];
  }
  return out;
}

/** Express middleware factory */
export const requirePermission = (resource, action) => (req, res, next) => {
  try { assertCan(req.user, resource, action); next(); } catch (e) { next(e); }
};
