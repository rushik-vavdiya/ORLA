import { useState } from "react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Empty, Modal, Skeleton } from "./ui.jsx";
import { money, day } from "../lib/format.js";

/** Finds people who look like the same customer and merges them into one record. */
export default function Duplicates({ onClose }) {
  const send = useSend();
  const res = useGet("/home/duplicates", undefined, { tag: "Contacts" });
  const [keep, setKeep] = useState({}); // group index -> contact id to keep
  const [busy, setBusy] = useState(null);
  const groups = res.data?.data ?? [];

  const merge = async (gi, g) => {
    const primary = keep[gi] ?? g.contacts[0].id;
    const others = g.contacts.filter((c) => c.id !== primary);
    if (!window.confirm(`Merge ${others.length} record${others.length > 1 ? "s" : ""} into ${g.contacts.find((c) => c.id === primary).email}?\n\nTheir orders, notes and history move to the kept record. This cannot be undone.`)) return;
    setBusy(gi);
    try {
      for (const o of others) await send({ url: "/contacts/merge", body: { primaryId: primary, duplicateId: o.id }, invalidates: ["Contacts", "Reports", "Orders"] });
      toast.success("Merged"); res.refetch();
    } catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };

  return (
    <Modal title="Find duplicate contacts" onClose={onClose} width="max-w-2xl">
      <div className="space-y-4 p-5">
        <p className="text-[13px] text-ink-soft">People who share a phone number, or the same name in the same city, may be one customer entered twice. Pick the record to keep and merge the rest into it.</p>
        {res.isLoading ? <Skeleton className="h-24" /> : !groups.length ? <Empty title="No duplicates found" body="Every contact looks unique. Check again after your next import." /> : groups.map((g, gi) => (
          <fieldset key={gi} className="rounded-lg border border-line">
            <legend className="ml-3 px-1.5"><Badge tone="warn">{g.reason}</Badge></legend>
            <ul className="divide-y divide-line">
              {g.contacts.map((c, ci) => {
                const on = (keep[gi] ?? g.contacts[0].id) === c.id;
                return (
                  <li key={c.id}><label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-ink/[0.03]">
                    <input type="radio" name={`keep-${gi}`} checked={on} onChange={() => setKeep({ ...keep, [gi]: c.id })} className="accent-[var(--color-clay)]" />
                    <span className="min-w-0 flex-1 text-[13px]"><span className="font-medium">{c.name || c.email}</span><span className="block truncate text-xs text-ink-soft">{c.email}{c.phone ? ` · ${c.phone}` : ""}{c.city ? ` · ${c.city}` : ""}</span></span>
                    <span className="shrink-0 text-right text-xs text-ink-soft"><span className="block">{c.orders} orders · {money(c.lifetimeValue)}</span><span className="block">added {day(c.createdAt)}{ci === 0 ? " (oldest)" : ""}</span></span>
                    {on && <Badge tone="ok">Keep</Badge>}
                  </label></li>
                );
              })}
            </ul>
            <div className="flex justify-end border-t border-line p-2"><Button size="sm" variant="primary" loading={busy === gi} onClick={() => merge(gi, g)}>Merge into the kept record</Button></div>
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}
