import { useState } from "react";
import { StickyNote, Phone, CalendarDays, CheckSquare, Mail, ShoppingBag, LifeBuoy, Zap, Briefcase, UserPlus, Tag as TagIcon, ShoppingCart, MousePointerClick } from "lucide-react";
import { useGet, useSend } from "../api/api.js";
import { Button, Empty, SkeletonRows, Textarea, Time } from "./ui.jsx";
import toast from "react-hot-toast";
import { useAuth } from "../lib/auth.js";
import { cx, humanize, money } from "../lib/format.js";
import { Pager, usePager } from "./Pager.jsx";

const ICON = { note: StickyNote, call: Phone, meeting: CalendarDays, task: CheckSquare, email: Mail, order: ShoppingBag, ticket: LifeBuoy, deal: Briefcase, event: Zap, page: MousePointerClick, cart: ShoppingCart, tag: TagIcon, contact: UserPlus };
const iconFor = (a) => ICON[a.type] ?? (a.title?.startsWith("Contact created") ? UserPlus : Zap);

export default function Timeline({ contactId }) {
  const { canWrite } = useAuth(); const send = useSend();
  const pager = usePager(contactId);
  const q = useGet(`/contacts/${contactId}/timeline`, { limit: 20, cursor: pager.cursor }, { tag: "Timeline" });
  const [note, setNote] = useState(""); const [busy, setBusy] = useState(false);
  const add = async (e) => {
    e.preventDefault(); if (!note.trim()) return; setBusy(true);
    try { await send({ url: `/contacts/${contactId}/notes`, body: { body: note.trim() }, invalidates: ["Timeline"] }); setNote(""); toast.success("Note added"); } catch (er) { toast.error(er.message); } finally { setBusy(false); }
  };
  return (
    <div>
      {canWrite && <form onSubmit={add} className="border-b border-line p-4"><Textarea aria-label="Add a note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note. Mention a teammate with @name." /><div className="mt-2 flex justify-end"><Button type="submit" size="sm" variant="primary" loading={busy} disabled={!note.trim()}>Add note</Button></div></form>}
      {q.isLoading ? <SkeletonRows rows={6} /> : !q.data?.data?.length ? <Empty title="No activity yet" body="Notes, emails, orders and events will appear here as they happen." /> : (
        <ol className="relative px-4 py-3">
          {q.data.data.map((a) => { const I = iconFor(a); return (
            <li key={a.id} className="relative flex gap-3 pb-4 last:pb-1">
              <span aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px bg-line" />
              <span aria-hidden className={cx("z-[1] grid size-7 shrink-0 place-items-center rounded-full border border-line bg-white", a.type === "order" && "text-ok", a.type === "ticket" && "text-warn")}><I className="size-3.5" /></span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-baseline justify-between gap-3"><p className="text-[13px] font-medium">{a.title || humanize(a.type)}</p><Time value={a.occurredAt} /></div>
                {a.body && <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">{a.body}</p>}
                {a.data?.total != null && <p className="tnum mt-0.5 text-xs text-ink-soft">{money(a.data.total)}</p>}
              </div>
            </li>); })}
        </ol>)}
      <Pager pager={pager} nextCursor={q.data?.nextCursor} loading={q.isFetching} />
    </div>
  );
}
