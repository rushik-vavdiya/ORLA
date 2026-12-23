import { BadRequestError } from "../../utils/errors.js";

/**
 * Segment filter language. A filter is a tree:
 *   { op: "and" | "or", rules: [ { field, operator, value } | <nested group> ] }
 * It is compiled to a Mongo filter from a WHITELIST of fields and operators. User JSON is never
 * passed to Mongo: every value is coerced to its field type and regexes are escaped.
 */

export const FIELDS = {
  email: "string", firstName: "string", lastName: "string", phone: "string", city: "string", country: "string", source: "string",
  rfmSegment: "string", firstOrderAt: "date", lastOrderAt: "date", lifecycleStage: "enum", leadScore: "number", lifetimeValue: "number", orderCount: "number",
  tags: "array", createdAt: "date", lastActivityAt: "date", unsubscribed: "boolean", ownerId: "id", companyId: "id",
};
export const LIFECYCLE_VALUES = ["subscriber", "lead", "mql", "sql", "customer", "churned"];

export const OPERATORS = {
  string: ["is", "is_not", "contains", "not_contains", "starts_with", "is_empty", "is_not_empty"],
  enum: ["is", "is_not", "in", "not_in"],
  number: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
  date: ["before", "after", "between", "within_last_days", "not_within_last_days", "is_empty", "is_not_empty"],
  array: ["has", "has_not", "has_any", "has_all", "is_empty", "is_not_empty"],
  boolean: ["is"],
  id: ["is", "is_not", "is_empty", "is_not_empty"],
  custom: ["is", "is_not", "contains", "gt", "lt", "is_empty", "is_not_empty"],
};
const NO_VALUE = new Set(["is_empty", "is_not_empty"]);
export const MAX_DEPTH = 4;
export const MAX_RULES = 50;

const CUSTOM_RE = /^customFields\.[A-Za-z0-9_ -]{1,64}$/;
export const fieldType = (field) => (FIELDS[field] ?? (CUSTOM_RE.test(field) ? "custom" : null));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bad = (m) => new BadRequestError(`Invalid segment filter: ${m}`);

function coerce(type, v, field) {
  switch (type) {
    case "string": if (typeof v !== "string" || v.length > 200) throw bad(`${field} needs text`); return v;
    case "number": { const n = typeof v === "number" ? v : Number(v); if (!Number.isFinite(n)) throw bad(`${field} needs a number`); return n; }
    case "date": { const d = new Date(v); if (Number.isNaN(d.getTime())) throw bad(`${field} needs a date`); return d; }
    case "boolean": if (typeof v !== "boolean") throw bad(`${field} needs true or false`); return v;
    case "enum": if (!LIFECYCLE_VALUES.includes(v)) throw bad(`${field} has an unknown value`); return v;
    case "id": if (typeof v !== "string" || !/^[a-f0-9]{24}$/i.test(v)) throw bad(`${field} needs an id`); return v;
    case "array": if (typeof v !== "string" || !v || v.length > 50) throw bad(`${field} needs a tag`); return v;
    case "custom": if (!["string", "number", "boolean"].includes(typeof v) || String(v).length > 200) throw bad(`${field} needs a simple value`); return v;
    default: throw bad("unknown type");
  }
}
const list = (type, v, field) => { if (!Array.isArray(v) || !v.length || v.length > 50) throw bad(`${field} needs a list`); return v.map((x) => coerce(type, x, field)); };
const EMPTY = { $in: [null, "", []] };

/** One rule to one Mongo clause. */
export function compileRule({ field, operator, value }) {
  const type = fieldType(field);
  if (!type) throw bad(`unknown field "${field}"`);
  if (!OPERATORS[type].includes(operator)) throw bad(`operator "${operator}" is not valid for ${field}`);
  if (operator === "is_empty") return type === "array" ? { $or: [{ [field]: { $exists: false } }, { [field]: { $size: 0 } }] } : { [field]: { $in: [null, ""] } };
  if (operator === "is_not_empty") return type === "array" ? { [field]: { $exists: true, $not: { $size: 0 } } } : { [field]: { $nin: [null, ""], $exists: true } };
  void EMPTY;
  const t = type === "custom" ? "custom" : type;
  switch (operator) {
    case "is": case "eq": return { [field]: coerce(t, value, field) };
    case "is_not": case "neq": return { [field]: { $ne: coerce(t, value, field) } };
    case "contains": return { [field]: { $regex: escapeRe(String(coerce("string", String(value), field))), $options: "i" } };
    case "not_contains": return { [field]: { $not: { $regex: escapeRe(coerce("string", value, field)), $options: "i" } } };
    case "starts_with": return { [field]: { $regex: `^${escapeRe(coerce("string", value, field))}`, $options: "i" } };
    case "in": return { [field]: { $in: list("enum", value, field) } };
    case "not_in": return { [field]: { $nin: list("enum", value, field) } };
    case "gt": case "after": return { [field]: { $gt: coerce(type === "custom" ? "number" : type, value, field) } };
    case "gte": return { [field]: { $gte: coerce(type, value, field) } };
    case "lt": case "before": return { [field]: { $lt: coerce(type === "custom" ? "number" : type, value, field) } };
    case "lte": return { [field]: { $lte: coerce(type, value, field) } };
    case "between": {
      if (!Array.isArray(value) || value.length !== 2) throw bad(`${field} between needs two values`);
      return { [field]: { $gte: coerce(type, value[0], field), $lte: coerce(type, value[1], field) } };
    }
    case "within_last_days": return { [field]: { $gte: new Date(Date.now() - coerce("number", value, field) * 86_400_000) } };
    // "not touched in N days" also matches contacts with no value at all
    case "not_within_last_days": return { $or: [{ [field]: { $lt: new Date(Date.now() - coerce("number", value, field) * 86_400_000) } }, { [field]: null }] };
    case "has": return { [field]: coerce("array", value, field) };
    case "has_not": return { [field]: { $ne: coerce("array", value, field) } };
    case "has_any": return { [field]: { $in: list("array", value, field) } };
    case "has_all": return { [field]: { $all: list("array", value, field) } };
    default: throw bad(`operator "${operator}"`);
  }
}

/** Compiles a filter tree. Throws BadRequestError on anything outside the whitelist. */
export function compileFilter(node, depth = 0, counter = { n: 0 }) {
  if (!node || typeof node !== "object") throw bad("filter must be an object");
  if (depth > MAX_DEPTH) throw bad("groups are nested too deeply");
  if (!["and", "or"].includes(node.op) || !Array.isArray(node.rules)) throw bad('a group needs op "and" or "or" and a rules list');
  const parts = node.rules.map((r) => {
    if (++counter.n > MAX_RULES) throw bad("too many rules");
    if (r && typeof r === "object" && "rules" in r) return compileFilter(r, depth + 1, counter);
    if (!r || typeof r !== "object" || typeof r.field !== "string" || typeof r.operator !== "string") throw bad("each rule needs field and operator");
    if (!NO_VALUE.has(r.operator) && r.value === undefined) throw bad(`${r.field} needs a value`);
    return compileRule(r);
  }).filter(Boolean);
  if (!parts.length) return {};
  return { [node.op === "and" ? "$and" : "$or"]: parts };
}

/** Field/operator catalogue for the segment builder UI. */
export const catalogue = () => ({
  fields: [...Object.entries(FIELDS).map(([field, type]) => ({ field, type, operators: OPERATORS[type], ...(type === "enum" && { values: LIFECYCLE_VALUES }) })), { field: "customFields.<key>", type: "custom", operators: OPERATORS.custom }],
  maxDepth: MAX_DEPTH,
});
