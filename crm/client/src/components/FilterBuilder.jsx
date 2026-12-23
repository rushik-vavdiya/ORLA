import { Plus, Trash2 } from "lucide-react";
import { useGet } from "../api/api.js";
import { Button, IconButton, Input, Select } from "./ui.jsx";
import { humanize } from "../lib/format.js";

const OPLABEL = { is: "is", is_not: "is not", contains: "contains", not_contains: "does not contain", starts_with: "starts with", is_empty: "is empty", is_not_empty: "is not empty", eq: "equals", neq: "does not equal", gt: "more than", gte: "at least", lt: "less than", lte: "at most", between: "between", before: "before", after: "after", within_last_days: "in the last (days)", not_within_last_days: "not in the last (days)", has: "has", has_not: "does not have", has_any: "has any of", has_all: "has all of", in: "is one of" };
const NOVALUE = new Set(["is_empty", "is_not_empty"]);
export const emptyFilter = () => ({ op: "and", rules: [] });

export function useCatalogue() { const q = useGet("/segments/catalogue", undefined, { tag: "Segments" }); return q.data?.data; }

function ValueInput({ def, rule, onChange, fieldsCat }) {
  const op = rule.operator; if (NOVALUE.has(op)) return <span className="px-2 text-xs text-ink-soft">no value needed</span>;
  const t = def?.type;
  const common = { "aria-label": "Value" };
  if (op === "between") { const [a, b] = Array.isArray(rule.value) ? rule.value : ["", ""]; const type = t === "date" ? "date" : "number"; return <div className="flex gap-1.5"><Input {...common} type={type} value={a ?? ""} onChange={(e) => onChange([e.target.value, b])} /><Input aria-label="Upper value" type={type} value={b ?? ""} onChange={(e) => onChange([a, e.target.value])} /></div>; }
  if (t === "enum") return <Select {...common} value={rule.value ?? ""} onChange={(e) => onChange(e.target.value)}><option value="">Choose...</option>{(def.options ?? ["subscriber", "lead", "mql", "sql", "customer", "churned"]).map((o) => <option key={o} value={o}>{humanize(o)}</option>)}</Select>;
  if (t === "boolean") return <Select {...common} value={String(rule.value ?? "")} onChange={(e) => onChange(e.target.value === "true")}><option value="">Choose...</option><option value="true">Yes</option><option value="false">No</option></Select>;
  if (t === "number" || op === "within_last_days" || op === "not_within_last_days") return <Input {...common} type="number" value={rule.value ?? ""} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
  if (t === "date") return <Input {...common} type="date" value={rule.value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  if (op === "has_any" || op === "has_all" || op === "in") return <Input {...common} placeholder="comma separated" value={Array.isArray(rule.value) ? rule.value.join(", ") : rule.value ?? ""} onChange={(e) => onChange(e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} />;
  return <Input {...common} value={rule.value ?? ""} onChange={(e) => onChange(e.target.value)} />;
}

/** Edits the same JSON the API stores: { op: "and"|"or", rules: [ {field, operator, value} | nested group ] } */
export default function FilterBuilder({ value, onChange, depth = 0 }) {
  const cat = useCatalogue();
  if (!cat) return <div className="skeleton h-10" />;
  const setRule = (i, r) => onChange({ ...value, rules: value.rules.map((x, j) => (j === i ? r : x)) });
  const del = (i) => onChange({ ...value, rules: value.rules.filter((_, j) => j !== i) });
  const fieldDef = (name) => cat.fields.find((f) => f.field === name) ?? (name?.startsWith("customFields.") ? cat.fields.find((f) => f.field.startsWith("customFields.")) : null);
  return (
    <div className={depth ? "rounded-lg border border-line bg-ink/[0.02] p-3" : ""}>
      <div className="mb-2 flex items-center gap-2 text-[13px]">Match<div className="w-24"><Select aria-label="Match all or any" value={value.op} onChange={(e) => onChange({ ...value, op: e.target.value })}><option value="and">all</option><option value="or">any</option></Select></div>of these:</div>
      <ul className="space-y-2">
        {value.rules.map((r, i) => r.rules ? (
          <li key={i} className="flex items-start gap-2"><div className="flex-1"><FilterBuilder depth={depth + 1} value={r} onChange={(x) => setRule(i, x)} /></div><IconButton label="Remove group" icon={Trash2} onClick={() => del(i)} /></li>
        ) : (
          <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto]">
            <Select aria-label="Field" value={r.field} onChange={(e) => { const d = fieldDef(e.target.value); setRule(i, { field: e.target.value, operator: d?.operators?.[0] ?? "is", value: "" }); }}>{cat.fields.filter((f) => !f.field.includes("<")).map((f) => <option key={f.field} value={f.field}>{humanize(f.field.replace(/([A-Z])/g, " $1")).toLowerCase().replace(/^./, (c) => c.toUpperCase())}</option>)}{r.field.startsWith("customFields.") && <option value={r.field}>{r.field.slice(13)} (custom)</option>}</Select>
            <Select aria-label="Condition" value={r.operator} onChange={(e) => setRule(i, { ...r, operator: e.target.value, value: NOVALUE.has(e.target.value) ? undefined : r.value })}>{(fieldDef(r.field)?.operators ?? ["is"]).map((o) => <option key={o} value={o}>{OPLABEL[o] ?? humanize(o)}</option>)}</Select>
            <div className="col-span-2 sm:col-span-1"><ValueInput def={fieldDef(r.field)} rule={r} onChange={(v) => setRule(i, { ...r, value: v })} /></div>
            <IconButton label="Remove condition" icon={Trash2} className="row-start-1 col-start-2 sm:row-start-auto sm:col-start-auto" onClick={() => del(i)} />
          </li>))}
      </ul>
      <div className="mt-2.5 flex gap-2"><Button size="sm" icon={Plus} onClick={() => onChange({ ...value, rules: [...value.rules, { field: "lifecycleStage", operator: "is", value: "" }] })}>Add condition</Button>{depth < (cat.maxDepth ?? 3) - 1 && <Button size="sm" variant="ghost" onClick={() => onChange({ ...value, rules: [...value.rules, { op: "or", rules: [{ field: "tags", operator: "has", value: "" }] }] })}>Add group</Button>}</div>
    </div>
  );
}

/** Drop empty rules so the API accepts the filter. */
export function cleanFilter(f) {
  const rules = f.rules.map((r) => (r.rules ? cleanFilter(r) : r)).filter((r) => r.rules ? r.rules.length : r.field && r.operator && (NOVALUE.has(r.operator) || (r.value !== "" && r.value !== undefined && !(Array.isArray(r.value) && !r.value.length))));
  return { op: f.op, rules };
}
