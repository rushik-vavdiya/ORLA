import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Search, CornerDownLeft, Sparkles, User, Briefcase, LifeBuoy, Building2, Moon, Plus, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { useGet, useSend } from "../api/api.js";
import { palette, setTheme } from "../store/index.js";
import { NAV } from "../layouts/nav.js";
import { Spinner, useDebounced, Kbd, Button } from "./ui.jsx";
import { cx, money } from "../lib/format.js";

/** Cmd/Ctrl+K. Jump to pages, run quick actions, find records, or ask a question in plain English. */
export default function CommandPalette() {
  const open = useSelector((s) => s.ui.palette);
  const theme = useSelector((s) => s.ui.theme);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const send = useSend();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const [ai, setAi] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const inputRef = useRef(null);
  const dq = useDebounced(q.trim(), 200);
  const close = () => { dispatch(palette(false)); setQ(""); setAi(null); setCursor(0); };

  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dispatch(palette(!open)); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dispatch]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 0); }, [open]);

  const records = useGet("/search", { q: dq }, { skip: !open || dq.length < 2 });
  const aiStatus = useGet("/ai/status", undefined, { tag: "Ai", skip: !open });
  const aiReady = aiStatus.data?.data?.ready;

  const items = useMemo(() => {
    const go = (to) => () => { close(); nav(to); };
    const needle = q.trim().toLowerCase();
    const pages = NAV.flatMap((g) => g.items).filter((i) => !needle || i.label.toLowerCase().includes(needle)).map((i) => ({ id: `p-${i.to}`, group: "Go to", label: i.label, icon: i.icon, run: go(i.to) }));
    const actions = [
      { id: "a-contact", label: "New contact", icon: Plus, run: go("/contacts?new=1") }, { id: "a-deal", label: "New deal", icon: Plus, run: go("/deals?new=1") }, { id: "a-ticket", label: "New ticket", icon: Plus, run: go("/tickets?new=1") },
      { id: "a-theme", label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode", icon: Moon, run: () => { dispatch(setTheme(theme === "dark" ? "light" : "dark")); close(); } },
    ].filter((a) => !needle || a.label.toLowerCase().includes(needle)).map((a) => ({ ...a, group: "Actions" }));
    const r = records.data?.data ?? {};
    const rec = [["contacts", "Contacts", User], ["companies", "Companies", Building2], ["deals", "Deals", Briefcase], ["tickets", "Tickets", LifeBuoy]].flatMap(([k, g, icon]) => (r[k] ?? []).map((x) => ({ id: `${k}-${x.id}`, group: g, label: x.title, hint: x.subtitle, icon, run: go(k === "companies" ? "/contacts" : x.url) })));
    return [...rec, ...(needle ? [...pages, ...actions] : [...actions, ...pages.slice(0, 8)])];
  }, [q, records.data, theme]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setCursor(0), [q, records.data]);
  if (!open) return null;

  const askAi = async () => {
    setAiBusy(true); setAi(null);
    try { setAi((await send({ url: "/ai/search", body: { query: q.trim() } })).data); } catch (e) { toast.error(e.message); } finally { setAiBusy(false); }
  };
  const saveSegment = async () => {
    try { await send({ url: "/segments", body: { name: q.trim().slice(0, 100), kind: "dynamic", filter: ai.filter }, invalidates: ["Segments"] }); toast.success("Saved as a segment"); close(); nav("/segments"); } catch (e) { toast.error(e.message); }
  };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); items[cursor]?.run(); }
    else if (e.key === "Escape") close();
  };
  let last = null;
  return createPortal(
    <div className="fixed inset-0 z-[60] anim-fade" role="presentation">
      <div className="absolute inset-0 bg-ink/45" onClick={close} />
      <div role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKey} className="anim-rise absolute left-1/2 top-[12vh] w-[calc(100%-24px)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden className="size-4 text-ink-soft" />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setAi(null); }} placeholder="Search people, deals, tickets, or jump anywhere" aria-label="Search" role="combobox" aria-expanded aria-controls="palette-list" className="h-12 flex-1 bg-transparent text-sm placeholder:text-ink-soft/70 focus:outline-none" />
          {records.isFetching && <Spinner className="size-4 text-ink-soft" />}
          <Kbd>Esc</Kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-1.5">
          {items.map((it, i) => {
            const head = it.group !== last; last = it.group;
            return (
              <li key={it.id} role="presentation">
                {head && <p className="eyebrow px-2.5 pb-1 pt-2.5">{it.group}</p>}
                <button role="option" aria-selected={i === cursor} onMouseMove={() => setCursor(i)} onClick={it.run} className={cx("flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px]", i === cursor && "bg-ink/6")}>
                  <it.icon aria-hidden className="size-4 shrink-0 text-ink-soft" /><span className="truncate">{it.label}</span>{it.hint && <span className="truncate text-xs text-ink-soft">{it.hint}</span>}{i === cursor && <CornerDownLeft aria-hidden className="ml-auto size-3.5 text-ink-soft" />}
                </button>
              </li>
            );
          })}
          {!items.length && !dq && <li className="px-3 py-6 text-center text-[13px] text-ink-soft">Type to search.</li>}
          {!items.length && dq.length >= 2 && !records.isFetching && <li className="px-3 py-6 text-center text-[13px] text-ink-soft">No matches for "{dq}".</li>}
        </ul>
        {aiReady && q.trim().length >= 3 && (
          <div className="border-t border-line bg-ivory/60 p-3">
            {!ai ? <Button size="sm" icon={Sparkles} loading={aiBusy} onClick={askAi}>Find contacts: "{q.trim().slice(0, 50)}"</Button> : (
              <div className="space-y-2 text-[13px]">
                <p><b className="tnum">{ai.count}</b> contacts match. <span className="text-ink-soft">{ai.explanation}</span></p>
                {ai.sample?.length > 0 && <p className="truncate text-xs text-ink-soft">{ai.sample.map((s) => s.email).join(", ")}</p>}
                <div className="flex gap-2"><Button size="sm" variant="primary" icon={ArrowRight} onClick={saveSegment}>Save as segment</Button><Button size="sm" variant="ghost" onClick={() => setAi(null)}>Dismiss</Button></div>
              </div>)}
          </div>
        )}
        <footer className="flex items-center gap-4 border-t border-line px-4 py-2 text-[11px] text-ink-soft"><span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span><span className="flex items-center gap-1"><Kbd>Enter</Kbd> open</span><span className="ml-auto">{money(0).slice(0, 0)}Cmd or Ctrl + K</span></footer>
      </div>
    </div>, document.body);
}
