import { useState } from "react";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import { useGet, useSend } from "../api/api.js";
import { Badge, Button, Modal, Skeleton } from "./ui.jsx";

const GROUP = (t) => (t.startsWith("order") ? "Orders" : t === "cart_abandoned" ? "Abandoned carts" : t === "ticket_created" ? "Support" : t === "deal_stage_changed" ? "Deals" : "Leads and customers");
const ORDER = ["Orders", "Abandoned carts", "Leads and customers", "Support", "Deals"];
const WHEN = { contact_created: "New contact", tag_added: "Tag added", order_placed: "Order placed", order_status: "Order status", cart_abandoned: "Cart abandoned", deal_stage_changed: "Deal stage", inbound_event: "Site event", no_activity: "Gone quiet", ticket_created: "Ticket created" };

/** Ready-made automations, grouped by what they are about. One click adds one. */
export default function RecipeGallery({ onClose }) {
  const send = useSend();
  const res = useGet("/automations/presets", undefined, { tag: "Automations" });
  const existing = useGet("/automations", undefined, { tag: "Automations" });
  const [busy, setBusy] = useState(null);
  const have = new Set((existing.data?.data ?? []).map((a) => a.preset).filter(Boolean));
  const groups = {};
  for (const p of res.data?.data ?? []) (groups[GROUP(p.trigger)] ??= []).push(p);

  const add = async (p, turnOn) => {
    setBusy(p.key);
    try {
      const a = await send({ url: `/automations/presets/${p.key}`, invalidates: ["Automations"] });
      if (turnOn) await send({ url: `/automations/${a.data.id}`, method: "PATCH", body: { active: true }, invalidates: ["Automations"] });
      toast.success(turnOn ? `${p.name} is on` : `${p.name} added, switched off`);
    } catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };

  return (
    <Modal title="Ready-made email automations" width="max-w-3xl" onClose={onClose}>
      <div className="space-y-6 p-5">
        <p className="text-[13px] text-ink-soft">Pick one and it is set up for you. You can read and change the wording any time. Order and support emails go to every customer; offers only go to people who agreed to marketing.</p>
        {res.isLoading ? <Skeleton className="h-32" /> : ORDER.filter((g) => groups[g]).map((g) => (
          <section key={g}>
            <h3 className="eyebrow mb-2">{g}</h3>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {groups[g].map((p) => (
                <li key={p.key} className="flex flex-col rounded-lg border border-line p-3">
                  <div className="flex items-start justify-between gap-2"><p className="text-[13px] font-medium">{p.name}</p><Badge>{WHEN[p.trigger] ?? p.trigger}</Badge></div>
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-soft">{p.description}</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    {have.has(p.key) ? <span className="inline-flex items-center gap-1 text-xs text-ok"><Check className="size-3.5" />Added</span> : <>
                      <Button size="sm" variant="primary" loading={busy === p.key} onClick={() => add(p, true)}>Add and turn on</Button>
                      <Button size="sm" disabled={busy === p.key} onClick={() => add(p, false)}>Add only</Button></>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
