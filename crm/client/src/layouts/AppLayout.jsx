import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Search, Moon, Sun, PanelLeftClose, PanelLeftOpen, Menu as MenuIcon, X, LogOut, Wifi, WifiOff, ChevronDown, Plus, UserPlus, Briefcase, CheckSquare, Send as SendIcon, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import { NAV } from "./nav.js";
import { useAuth } from "../lib/auth.js";
import { useSend, api } from "../api/api.js";
import { connectSocket, disconnectSocket } from "../api/socket.js";
import { mobileNav, openDrawer, palette, setTheme, toggleRail } from "../store/index.js";
import ContactForm from "../components/ContactForm.jsx";
import TaskForm from "../components/TaskForm.jsx";
import NotificationBell from "../components/NotificationBell.jsx";
import CommandPalette from "../components/CommandPalette.jsx";
import DetailDrawer from "../components/DetailDrawer.jsx";
import { Avatar, Button, IconButton, Kbd, Menu, Skeleton } from "../components/ui.jsx";
import { cx } from "../lib/format.js";

function RailLink({ i, collapsed, onNavigate }) {
  return (
    <li><NavLink to={i.to} end={i.end} onClick={onNavigate} title={collapsed ? `${i.label}: ${i.hint}` : i.hint} className={({ isActive }) => cx("flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors", collapsed && "justify-center", isActive ? "bg-ink text-ivory" : "text-ink-soft hover:bg-ink/5 hover:text-ink")}>
      <i.icon aria-hidden className="size-[18px] shrink-0" />{!collapsed && i.label}{collapsed && <span className="sr-only">{i.label}</span>}</NavLink></li>
  );
}

function Rail({ collapsed, onNavigate }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [more, setMore] = useState(() => localStorage.getItem("crm.nav.more") === "open");
  const toggleMore = () => { const v = !more; setMore(v); localStorage.setItem("crm.nav.more", v ? "open" : "closed"); };
  const scroll = NAV.filter((g) => !g.pin), pinned = NAV.filter((g) => g.pin);
  return (
    <nav aria-label="Main" className="flex h-full flex-col">
      <div className={cx("flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-4", collapsed && "justify-center px-0")}>
        <span aria-hidden className="grid size-7 place-items-center rounded-md bg-ink font-editorial text-lg leading-none text-ivory">O</span>
        {!collapsed && <div className="min-w-0"><p className="font-display text-sm font-semibold leading-tight">ORLA CRM</p><p className="truncate text-[11px] leading-tight text-ink-soft">{user?.tenant?.name}</p></div>}
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {scroll.map((g) => {
          const here = g.items.some((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
          const open = !g.more || collapsed || more || here;
          return (
            <div key={g.group}>
              {!collapsed && (g.more
                ? <button type="button" onClick={toggleMore} aria-expanded={open} className="eyebrow mb-1 flex w-full items-center justify-between rounded px-2 py-0.5 hover:text-ink">{g.group}<ChevronDown aria-hidden className={cx("size-3.5 transition-transform", !open && "-rotate-90")} /></button>
                : <p className="eyebrow mb-1 px-2">{g.group}</p>)}
              {open && <ul className="space-y-0.5">{g.items.map((i) => <RailLink key={i.to} i={i} collapsed={collapsed} onNavigate={onNavigate} />)}</ul>}
            </div>
          );
        })}
      </div>
      <div className="shrink-0 border-t border-line px-2.5 py-2"><ul>{pinned.flatMap((g) => g.items).map((i) => <RailLink key={i.to} i={i} collapsed={collapsed} onNavigate={onNavigate} />)}</ul></div>
    </nav>
  );
}

export default function AppLayout() {
  const { user, loading, error, canWrite } = useAuth();
  const [quick, setQuick] = useState(null);
  const ui = useSelector((s) => s.ui);
  const live = useSelector((s) => s.live);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const loc = useLocation();
  const send = useSend();

  useEffect(() => { if (user) connectSocket(); }, [user]);
  useEffect(() => { dispatch(mobileNav(false)); }, [loc.pathname, dispatch]);

  if (loading) return <div className="grid min-h-screen place-items-center"><div className="w-64 space-y-3"><Skeleton className="h-6" /><Skeleton className="h-4 w-2/3" /></div></div>;
  if (error?.status === 401 || !user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;

  const collapsed = ui.railCollapsed;
  const others = live.presence.filter((p) => p.id !== user.id);
  const logout = async () => { await send({ url: "/auth/logout" }).catch(() => {}); disconnectSocket(); dispatch(api.util.resetApiState()); nav("/login"); toast.success("Signed out"); };

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-ivory">Skip to content</a>
      <aside className={cx("fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-white transition-[width] duration-200 lg:block", collapsed ? "w-16" : "w-60")}><Rail collapsed={collapsed} /></aside>
      {ui.mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-ink/40" onClick={() => dispatch(mobileNav(false))} /><aside className="anim-slide absolute inset-y-0 left-0 w-64 border-r border-line bg-white"><Rail onNavigate={() => dispatch(mobileNav(false))} /></aside></div>
      )}
      <div className={cx("transition-[padding] duration-200", collapsed ? "lg:pl-16" : "lg:pl-60")}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-ivory/90 px-3 backdrop-blur sm:px-5">
          <IconButton label="Open menu" icon={MenuIcon} className="lg:hidden" onClick={() => dispatch(mobileNav(true))} />
          <IconButton label={collapsed ? "Expand sidebar" : "Collapse sidebar"} icon={collapsed ? PanelLeftOpen : PanelLeftClose} className="hidden lg:grid" onClick={() => dispatch(toggleRail())} />
          <button onClick={() => dispatch(palette(true))} className="flex h-9 min-w-0 max-w-md flex-1 items-center gap-2.5 rounded-md border border-line bg-white px-3 text-left text-[13px] text-ink-soft hover:border-ink/30">
            <Search aria-hidden className="size-4 shrink-0" /><span className="truncate">Search or jump to...</span><span className="ml-auto hidden gap-1 sm:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
          </button>
          <div className="ml-auto flex items-center gap-1">
            {canWrite && <Menu trigger={<Button variant="primary" size="sm" icon={Plus} aria-label="Create new" className="mr-1"><span className="hidden sm:inline">New</span></Button>} items={[
              { label: "Contact", icon: UserPlus, onClick: () => setQuick("contact") },
              { label: "Deal", icon: Briefcase, onClick: () => dispatch(openDrawer({ kind: "deal" })) },
              { label: "Task", icon: CheckSquare, onClick: () => setQuick("task") },
              { label: "Campaign", icon: SendIcon, onClick: () => nav("/campaigns") },
              { divider: true },
              { label: "Connect a project", icon: BookOpen, onClick: () => nav("/docs") },
            ]} />}
            {others.length > 0 && <div className="mr-1 hidden items-center -space-x-2 sm:flex" aria-label={`${others.length} teammate${others.length > 1 ? "s" : ""} online`} title={others.map((o) => o.name).join(", ")}>{others.slice(0, 4).map((o) => <span key={o.id} className="rounded-full ring-2 ring-ivory"><Avatar name={o.name} size={26} /></span>)}</div>}
            <span title={live.connected ? "Live updates on" : "Reconnecting..."} className="hidden px-1 text-ink-soft sm:block">{live.connected ? <Wifi aria-label="Live updates on" className="size-4" /> : <WifiOff aria-label="Live updates off" className="size-4 text-warn" />}</span>
            <IconButton label={ui.theme === "dark" ? "Light mode" : "Dark mode"} icon={ui.theme === "dark" ? Sun : Moon} onClick={() => dispatch(setTheme(ui.theme === "dark" ? "light" : "dark"))} />
            <NotificationBell />
            <Menu trigger={<button aria-label="Account menu" className="ml-1 rounded-full"><Avatar name={user.name} size={30} /></button>} items={[{ label: user.name, onClick: () => {} }, { label: `${user.email} (${user.role})`, onClick: () => {} }, { divider: true }, { label: "Settings", onClick: () => nav("/settings") }, { label: "Sign out", icon: LogOut, onClick: logout }]} />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1500px] px-3 py-6 sm:px-6"><Outlet /></main>
      </div>
      {quick === "contact" && <ContactForm onClose={() => setQuick(null)} />}
      {quick === "task" && <TaskForm onClose={() => setQuick(null)} />}
      <CommandPalette />
      <DetailDrawer />
    </div>
  );
}
