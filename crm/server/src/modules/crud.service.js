import { NotFoundError } from "../utils/errors.js";
import { recordAudit } from "./audit/audit.service.js";
import { assertCan, scopeFilter, filterFields } from "./rbac/rbac.js";

/**
 * Base service shared by modules. Applies RBAC, record scope, field filtering and audit
 * in one place. Tenant scoping is enforced by the model plugin underneath.
 * @param {import("mongoose").Model} Model
 * @param {string} resource RBAC resource name, also the audit entity name
 */
export function createCrudService(Model, resource) {
  const actorOf = (user) => ({ id: String(user.id), name: user.name, kind: user.kind || "user" });
  return {
    /** @param {object} user acting user @param {object} filter extra mongo filter (already validated) */
    async list(user, filter = {}, { limit = 50, sort = { createdAt: -1 } } = {}) {
      assertCan(user, resource, "read");
      const rows = await Model.find({ ...filter, ...scopeFilter(user, resource) }).sort(sort).limit(Math.min(limit, 200)).lean();
      return rows.map((r) => filterFields(user, resource, r));
    },
    async get(user, id) {
      assertCan(user, resource, "read");
      const doc = await Model.findOne({ _id: id, ...scopeFilter(user, resource) }).lean();
      if (!doc) throw new NotFoundError();
      return filterFields(user, resource, doc);
    },
    async create(user, data, requestId) {
      assertCan(user, resource, "write");
      const doc = await Model.create(data);
      await recordAudit({ actor: actorOf(user), entity: resource, entityId: doc._id, action: "create", after: doc, requestId });
      return doc.toObject();
    },
    async update(user, id, patch, requestId) {
      assertCan(user, resource, "write");
      const before = await Model.findOne({ _id: id, ...scopeFilter(user, resource) }).lean();
      if (!before) throw new NotFoundError();
      const after = await Model.findOneAndUpdate({ _id: id }, { $set: patch }, { returnDocument: "after", runValidators: true }).lean();
      await recordAudit({ actor: actorOf(user), entity: resource, entityId: id, action: "update", before, after, requestId });
      return after;
    },
    async remove(user, id, requestId) {
      assertCan(user, resource, "delete");
      const before = await Model.findOneAndDelete({ _id: id, ...scopeFilter(user, resource) }).lean();
      if (!before) throw new NotFoundError();
      await recordAudit({ actor: actorOf(user), entity: resource, entityId: id, action: "delete", before, requestId });
    },
  };
}
