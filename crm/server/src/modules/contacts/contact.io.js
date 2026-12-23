import { z } from "zod";
import { parseCsv, line } from "./csv.js";
import { upsertContactSchema } from "./contact.validation.js";
import { upsertContact, findByIdentifier, addTags, updateContact, deleteContact, buildContactFilter } from "./contact.service.js";
import { Contact } from "./contact.model.js";
import { SegmentMember } from "../segments/segment.model.js";
import { BadRequestError } from "../../utils/errors.js";

export const MAX_IMPORT_ROWS = 5000;
export const TARGETS = ["email", "externalId", "firstName", "lastName", "phone", "city", "country", "source", "lifecycleStage", "leadScore", "tags", "consent.marketing"];
const GUESS = {
  email: ["email", "e-mail", "emailaddress", "mail"], externalId: ["id", "externalid", "customerid", "userid"], firstName: ["firstname", "first", "givenname", "fname"], lastName: ["lastname", "last", "surname", "familyname", "lname"],
  phone: ["phone", "mobile", "telephone", "tel", "phonenumber"], city: ["city", "town"], country: ["country"], source: ["source", "channel"], lifecycleStage: ["lifecycle", "lifecyclestage", "stage"], leadScore: ["leadscore", "score"], tags: ["tags", "labels"], "consent.marketing": ["marketingconsent", "consent", "optin", "subscribed"],
};
const norm = (h) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Suggests a target field for each header (customFields.<header> when unknown but safe). */
export function suggestMapping(headers) {
  const used = new Set();
  return Object.fromEntries(headers.map((h) => {
    const n = norm(h);
    const hit = Object.entries(GUESS).find(([t, names]) => !used.has(t) && names.includes(n))?.[0];
    if (hit) { used.add(hit); return [h, hit]; }
    return [h, /^[A-Za-z0-9_ -]{1,64}$/.test(h.trim()) && n ? `customFields.${h.trim()}` : "skip"];
  }));
}

export function readCsv(text) {
  let rows;
  try { rows = parseCsv(text); } catch (e) { throw new BadRequestError(e.message); }
  if (rows.length < 2) throw new BadRequestError("The file needs a header row and at least one data row");
  const headers = rows[0].map((h) => h.trim());
  if (new Set(headers).size !== headers.length) throw new BadRequestError("Two columns have the same name");
  if (rows.length - 1 > MAX_IMPORT_ROWS) throw new BadRequestError(`Import at most ${MAX_IMPORT_ROWS} rows at a time (this file has ${rows.length - 1})`);
  return { headers, rows: rows.slice(1) };
}

export function previewCsv(text) {
  const { headers, rows } = readCsv(text);
  return { headers, rows: rows.length, sample: rows.slice(0, 5), suggestedMapping: suggestMapping(headers), targets: TARGETS };
}

const YES = /^(1|y|yes|true|t|opted[- ]?in|subscribed)$/i;

/** Converts one CSV row to a contact payload using the mapping. Never invents consent. */
function toContact(headers, mapping, row, defaults) {
  const out = { customFields: {}, tags: [...(defaults.tags ?? [])] };
  headers.forEach((h, i) => {
    const target = mapping[h]; const raw = (row[i] ?? "").trim();
    if (!target || target === "skip" || raw === "") return;
    if (target === "tags") out.tags.push(...raw.split(/[;|,]/).map((t) => t.trim()).filter(Boolean));
    else if (target === "consent.marketing") out.consent = { marketing: YES.test(raw) };
    else if (target === "leadScore") out.leadScore = Number(raw);
    else if (target === "lifecycleStage") out.lifecycleStage = raw.toLowerCase();
    else if (target === "email") out.email = raw.toLowerCase();
    else if (target.startsWith("customFields.")) out.customFields[target.slice(13)] = raw;
    else out[target] = raw;
  });
  if (!Object.keys(out.customFields).length) delete out.customFields;
  if (!out.tags.length) delete out.tags;
  if (defaults.source && !out.source) out.source = defaults.source;
  return out;
}

export const mappingSchema = z.record(z.string().max(200), z.string().refine((t) => t === "skip" || TARGETS.includes(t) || /^customFields\.[A-Za-z0-9_ -]{1,64}$/.test(t), "Unknown target field")).refine((m) => Object.keys(m).length <= 200);

/**
 * Imports rows one by one through the same upsert as the API (so tags, events, automations and audit
 * all fire). Bad rows are reported with their line number and never stop the run. dryRun changes nothing.
 */
export async function importCsv(text, { mapping, dryRun = false, tags = [], source = "import" }, ctx) {
  const { headers, rows } = readCsv(text);
  const targets = Object.values(mapping);
  if (!targets.includes("email") && !targets.includes("externalId")) throw new BadRequestError("Map a column to email or externalId so rows can be matched");
  for (const h of Object.keys(mapping)) if (!headers.includes(h)) throw new BadRequestError(`Mapping mentions a column that is not in the file: ${h}`);
  const result = { rows: rows.length, created: 0, updated: 0, failed: 0, errors: [], dryRun };
  for (let n = 0; n < rows.length; n++) {
    const line_ = n + 2;
    const parsed = upsertContactSchema.safeParse(toContact(headers, mapping, rows[n], { tags, source }));
    if (!parsed.success) { result.failed++; if (result.errors.length < 50) result.errors.push({ line: line_, message: parsed.error.issues.map((i) => `${i.path.join(".") || "row"}: ${i.message}`).join("; ") }); continue; }
    try {
      if (dryRun) (await findByIdentifier(parsed.data)) ? result.updated++ : result.created++;
      else (await upsertContact(parsed.data, { ...ctx, source: "import" })).created ? result.created++ : result.updated++;
    } catch (e) { result.failed++; if (result.errors.length < 50) result.errors.push({ line: line_, message: e.message }); }
  }
  return result;
}

const EXPORT_COLUMNS = ["email", "firstName", "lastName", "phone", "city", "country", "source", "lifecycleStage", "leadScore", "tags", "lifetimeValue", "orderCount", "rfmSegment", "unsubscribed", "createdAt"];
export const EXPORT_LIMIT = 100_000;

/** Streams matching contacts as CSV in id order, 500 at a time, so memory stays flat. */
export async function exportCsv(query, scope, write) {
  const filter = buildContactFilter(query, scope);
  if (filter.$or?.[0]?.$text) { filter.$text = filter.$or[0].$text; delete filter.$or; }
  write("\uFEFF" + line([...EXPORT_COLUMNS, "marketingConsent"]));
  let lastId = null, sent = 0;
  for (;;) {
    const batch = await Contact.find({ ...filter, ...(lastId && { _id: { $gt: lastId } }) }).sort({ _id: 1 }).limit(500).lean();
    if (!batch.length) break;
    for (const c of batch) {
      write(line([...EXPORT_COLUMNS.map((k) => (k === "tags" ? (c.tags ?? []).join(";") : c[k])), c.consent?.marketing ? "yes" : "no"]));
      if (++sent >= EXPORT_LIMIT) return sent;
    }
    lastId = batch.at(-1)._id;
  }
  return sent;
}

// ---------- bulk actions ----------

export const bulkSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).min(1).max(500),
  action: z.enum(["add_tag", "remove_tag", "set_owner", "set_lifecycle", "delete", "add_to_segment"]),
  tag: z.string().trim().min(1).max(50).optional(),
  ownerId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
  lifecycleStage: z.enum(["subscriber", "lead", "mql", "sql", "customer", "churned"]).optional(),
  segmentId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
}).strict().superRefine((b, c) => {
  const need = { add_tag: "tag", remove_tag: "tag", set_lifecycle: "lifecycleStage", add_to_segment: "segmentId" }[b.action];
  if (need && !b[need]) c.addIssue({ code: "custom", message: `${need} is required for ${b.action}`, path: [need] });
  if (b.action === "set_owner" && b.ownerId === undefined) c.addIssue({ code: "custom", message: "ownerId is required (null unassigns)", path: ["ownerId"] });
});

/** Applies one action to up to 500 contacts inside the caller's record scope. Out-of-scope ids are reported, not touched. */
export async function bulk(b, ctx, scope) {
  const mine = await Contact.find({ _id: { $in: b.ids }, mergedInto: null, ...scope }).select("email externalId").lean();
  const ok = new Map(mine.map((c) => [String(c._id), c]));
  const result = { requested: b.ids.length, done: 0, skipped: b.ids.length - ok.size, errors: [] };
  if (b.action === "add_to_segment") {
    const { Segment } = await import("../segments/segment.model.js");
    const seg = await Segment.findById(b.segmentId).lean();
    if (!seg || seg.kind !== "static") throw new BadRequestError("Pick a static list to add contacts to");
    for (const id of ok.keys()) { await SegmentMember.updateOne({ segmentId: seg._id, contactId: id }, { $setOnInsert: { segmentId: seg._id, contactId: id } }, { upsert: true }); result.done++; }
    return result;
  }
  for (const [id, c] of ok) {
    try {
      if (b.action === "add_tag") await addTags(c.email ? { email: c.email } : { externalId: c.externalId }, [b.tag], ctx);
      else if (b.action === "remove_tag") await Contact.updateOne({ _id: id }, { $pull: { tags: b.tag } });
      else if (b.action === "set_owner") await updateContact(id, { ownerId: b.ownerId }, ctx, scope);
      else if (b.action === "set_lifecycle") await updateContact(id, { lifecycleStage: b.lifecycleStage }, ctx, scope);
      else if (b.action === "delete") await deleteContact(id, ctx, scope);
      result.done++;
    } catch (e) { result.errors.push({ id, message: e.message }); }
  }
  return result;
}
