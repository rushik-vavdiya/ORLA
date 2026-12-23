import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Bell, CheckCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { Empty, IconButton, Skeleton, Time } from "./ui.jsx";
import { cx } from "../lib/format.js";

const link = (n) => (n.refs?.contactId ? `/contacts/${n.refs.contactId}` : n.refs?.ticketId ? `/tickets/${n.refs.ticketId}` : n.refs?.dealId ? "/deals" : n.refs?.activityId ? "/tasks" : "/");

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const nav = useNavigate();
  const send = useSend();
  const { data, isLoading } = useGet("/notifications", { limit: 15 }, { tag: "Notifications" });
  const incoming = useSelector((s) => s.live.incoming[0]);
  const unread = data?.unread ?? 0;

  useEffect(() => { if (incoming) toast(incoming.title, { icon: null, id: incoming.id }); }, [incoming]);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);

  const markAll = () => send({ url: "/notifications/read", body: { all: true }, invalidates: ["Notifications"] }).catch((e) => toast.error(e.message));
  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <IconButton label={unread ? `Notifications, ${unread} unread` : "Notifications"} icon={Bell} onClick={() => setOpen((o) => !o)} aria-expanded={open} />
        {unread > 0 && <span aria-hidden className="tnum pointer-events-none absolute -right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-semibold leading-4 text-white">{unread > 9 ? "9+" : unread}</span>}
      </div>
      {open && (
        <div role="dialog" aria-label="Notifications" className="anim-fade absolute right-0 z-40 mt-1 w-[min(92vw,360px)] overflow-hidden rounded-xl border border-line bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-line px-4 py-2.5"><h2 className="font-display text-sm font-semibold">Notifications</h2>{unread > 0 && <button onClick={markAll} className="inline-flex items-center gap-1 text-xs text-clay hover:underline"><CheckCheck className="size-3.5" />Mark all read</button>}</header>
          <div className="max-h-[60vh] overflow-y-auto">
            {isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-4" /><Skeleton className="h-4" /><Skeleton className="h-4" /></div>
              : !data?.data?.length ? <Empty icon={Bell} title="You are all caught up" body="Mentions, assigned tasks and SLA warnings show up here." />
              : <ul>{data.data.map((n) => (
                <li key={n.id}><button onClick={() => { if (!n.read) send({ url: "/notifications/read", body: { ids: [n.id] }, invalidates: ["Notifications"] }); setOpen(false); nav(link(n)); }} className="flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left hover:bg-ink/4">
                  <span aria-hidden className={cx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-clay")} />
                  <span className="min-w-0 flex-1"><span className={cx("block text-[13px]", !n.read && "font-medium")}>{n.title}</span><span className="text-xs"><Time value={n.createdAt} /></span></span>
                </button></li>))}</ul>}
          </div>
        </div>
      )}
    </div>
  );
}
