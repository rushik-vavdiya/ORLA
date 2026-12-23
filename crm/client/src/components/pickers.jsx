import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useGet } from "../api/api.js";
import { Select, Spinner, useDebounced, Input } from "./ui.jsx";
import { fullName } from "../lib/format.js";

/** Searchable single-contact picker (server-side search, so it works with thousands of contacts). */
export function ContactPicker({ value, onChange, disabled, id }) {
  const [q, setQ] = useState(""); const [open, setOpen] = useState(false);
  const dq = useDebounced(q.trim(), 200);
  const cur = useGet(`/contacts/${value}`, undefined, { tag: "Contact", skip: !value });
  const res = useGet("/contacts", { q: dq, limit: 8, fields: ["email", "firstName", "lastName"] }, { skip: !open });
  const ref = useRef(null);
  useEffect(() => { const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); }; document.addEventListener("mousedown", off); return () => document.removeEventListener("mousedown", off); }, []);
  if (value && !open) return <div className="flex h-9 items-center justify-between rounded-md border border-line bg-white px-3 text-[13px]"><span className="truncate">{cur.data?.data ? fullName(cur.data.data) : "Loading..."}</span>{!disabled && <button type="button" aria-label="Clear contact" onClick={() => onChange("")} className="text-ink-soft hover:text-ink"><X className="size-4" /></button>}</div>;
  return (
    <div ref={ref} className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
      <Input id={id} disabled={disabled} className="pl-8" placeholder="Search by name or email" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} role="combobox" aria-expanded={open} />
      {open && <ul role="listbox" className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-xl">
        {res.isFetching && <li className="flex justify-center p-2"><Spinner /></li>}
        {!res.isFetching && !(res.data?.data?.length) && <li className="px-3 py-2 text-[13px] text-ink-soft">No contacts found.</li>}
        {res.data?.data?.map((c) => <li key={c.id}><button type="button" role="option" aria-selected="false" onClick={() => { onChange(c.id); setOpen(false); setQ(""); }} className="flex w-full flex-col rounded px-2.5 py-1.5 text-left text-[13px] hover:bg-ink/5"><span>{fullName(c)}</span><span className="text-xs text-ink-soft">{c.email}</span></button></li>)}
      </ul>}
    </div>
  );
}

export function useTeam() { const t = useGet("/team", undefined, { tag: "Team" }); return (t.data?.data ?? []).filter((m) => m.active); }
export function OwnerSelect({ value, onChange, disabled, allowNone, noneLabel = "Unassigned", id }) {
  const team = useTeam();
  return <Select id={id} value={value ?? ""} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{allowNone && <option value="">{noneLabel}</option>}{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>;
}
export const teamName = (team, id) => team.find((m) => m.id === id)?.name ?? "";
