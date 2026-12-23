import { cloneElement, forwardRef, isValidElement, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, ChevronDown, Check, Inbox } from "lucide-react";
import { cx, initials, ago, dateTime } from "../lib/format.js";

export const Spinner = ({ className }) => <Loader2 aria-hidden className={cx("animate-spin", className ?? "size-4")} />;

const BTN = {
  primary: "bg-ink text-ivory hover:bg-clay border-transparent",
  clay: "bg-clay text-white hover:opacity-90 border-transparent",
  secondary: "bg-white text-ink border-line hover:border-ink/40",
  ghost: "bg-transparent text-ink border-transparent hover:bg-ink/5",
  danger: "bg-bad text-white border-transparent hover:opacity-90",
  quiet: "bg-transparent text-ink-soft border-transparent hover:text-ink",
};
export const Button = forwardRef(function Button({ variant = "secondary", size = "md", loading, icon: Icon, children, className, disabled, type = "button", ...p }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={cx("inline-flex items-center justify-center gap-2 rounded-md border font-medium transition-colors disabled:opacity-50 whitespace-nowrap", size === "sm" ? "h-8 px-2.5 text-[13px]" : size === "lg" ? "h-11 px-5 text-sm" : "h-9 px-3.5 text-[13px]", BTN[variant], className)} {...p}>
      {loading ? <Spinner className="size-3.5" /> : Icon && <Icon aria-hidden className="size-4" />}
      {children}
    </button>
  );
});
export const IconButton = forwardRef(function IconButton({ label, icon: Icon, className, ...p }, ref) {
  return <button ref={ref} type="button" aria-label={label} title={label} className={cx("grid size-9 place-items-center rounded-md text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink", className)} {...p}><Icon aria-hidden className="size-[18px]" /></button>;
});

const FIELD = "w-full rounded-md border border-line bg-white px-3 text-[13px] text-ink placeholder:text-ink-soft/70 transition-colors hover:border-ink/30 focus:border-clay focus:outline-none disabled:opacity-60";
export const Input = forwardRef(function Input({ className, ...p }, ref) { return <input ref={ref} className={cx(FIELD, "h-9", className)} {...p} />; });
export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...p }, ref) { return <textarea ref={ref} rows={rows} className={cx(FIELD, "py-2 leading-relaxed", className)} {...p} />; });
export const Select = forwardRef(function Select({ className, children, ...p }, ref) {
  return <div className="relative"><select ref={ref} className={cx(FIELD, "h-9 appearance-none pr-8", className)} {...p}>{children}</select><ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" /></div>;
});
export function Field({ label, hint, error, children, className }) {
  const id = useId();
  return (
    <div className={cx("space-y-1.5", className)}>
      {label && <label htmlFor={id} className="block text-xs font-medium text-ink">{label}</label>}
      {isValidElement(children) ? cloneElement(children, { id, "aria-invalid": !!error || undefined, ...children.props }) : children}
      {error ? <p role="alert" className="text-xs text-bad">{error}</p> : hint && <p className="text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
export function Check_({ checked, onChange, label, disabled }) {
  return <label className="inline-flex cursor-pointer items-center gap-2 text-[13px]"><input type="checkbox" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--clay)]" />{label}</label>;
}

const TONE = { neutral: "bg-ink/6 text-ink", clay: "bg-clay/12 text-clay", ok: "bg-ok/14 text-ok", warn: "bg-warn/16 text-warn", bad: "bg-bad/14 text-bad" };
export const Badge = ({ tone = "neutral", children, className }) => <span className={cx("inline-flex h-5 items-center rounded px-1.5 text-[11px] font-medium leading-none", TONE[tone], className)}>{children}</span>;
export const Tag = ({ children, onRemove }) => <span className="inline-flex h-5 items-center gap-1 rounded-full border border-line px-2 text-[11px]">{children}{onRemove && <button type="button" aria-label={`Remove ${children}`} onClick={onRemove} className="text-ink-soft hover:text-ink"><X className="size-3" /></button>}</span>;

export const Card = ({ className, children, ...p }) => <section className={cx("rounded-xl border border-line bg-white", className)} {...p}>{children}</section>;
export const CardHead = ({ title, sub, action }) => (
  <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
    <div><h2 className="font-display text-[15px] font-semibold">{title}</h2>{sub && <p className="mt-0.5 text-xs text-ink-soft">{sub}</p>}</div>{action}
  </header>
);
export const Skeleton = ({ className }) => <div aria-hidden className={cx("skeleton", className ?? "h-4 w-full")} />;
export const SkeletonRows = ({ rows = 6 }) => <div role="status" aria-label="Loading" className="space-y-3 p-4">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-5" />)}</div>;

export function Empty({ icon: Icon = Inbox, title, body, action }) {
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <div className="max-w-sm"><Icon aria-hidden className="mx-auto mb-3 size-8 text-ink-soft" strokeWidth={1.4} /><h3 className="font-display text-[15px] font-semibold">{title}</h3>{body && <p className="mt-1 text-[13px] text-ink-soft">{body}</p>}{action && <div className="mt-4">{action}</div>}</div>
    </div>
  );
}
export const ErrorState = ({ error, retry }) => <Empty title="That did not load" body={error?.message ?? "Something went wrong."} action={retry && <Button onClick={retry}>Try again</Button>} />;

export const Avatar = ({ name, size = 28, className }) => {
  const hue = [...(name ?? "?")].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  const bg = ["#9A4E32", "#3F6B4E", "#5B5446", "#7A5C2E", "#6A4A55"][hue];
  return <span aria-hidden className={cx("inline-grid shrink-0 place-items-center rounded-full font-medium text-white", className)} style={{ width: size, height: size, background: bg, fontSize: size * 0.4 }}>{initials(name)}</span>;
};
export const Time = ({ value }) => <time dateTime={value} title={dateTime(value)} className="tnum text-ink-soft">{ago(value)}</time>;

/** Plain-language explainer for a page. Open the first time, then stays closed until the ? is pressed. */
function useHelp(id) {
  const key = `crm.help.${id}`;
  const [open, setOpen] = useState(() => localStorage.getItem(key) == null);
  return [open, (v) => { setOpen(v); localStorage.setItem(key, v ? "open" : "closed"); }];
}
export function PageHeader({ title, sub, actions, eyebrow, help }) {
  const [open, set] = useHelp(typeof title === "string" ? title : eyebrow);
  return (
    <>
      <header className={cx("flex flex-wrap items-end justify-between gap-3", help && open ? "mb-3" : "mb-5")}>
        <div className="min-w-0 flex-1">{eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}<div className="flex items-end gap-2.5"><h1 className="font-editorial text-[34px] leading-none">{title}</h1>{help && <button type="button" onClick={() => set(!open)} aria-expanded={open} aria-label="What is this page?" title="What is this page?" className={cx("mb-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors", open ? "border-clay bg-clay text-white" : "border-line text-ink-soft hover:border-clay hover:text-clay")}>?</button>}</div>{sub && <p className="mt-1.5 text-[13px] text-ink-soft">{sub}</p>}</div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {help && open && <p role="note" className="anim-fade mb-5 rounded-lg border border-clay/25 bg-clay/[0.06] px-4 py-3 text-[13px] leading-relaxed text-ink">{help} <button type="button" onClick={() => set(false)} className="ml-1 font-medium text-clay underline underline-offset-2">Got it</button></p>}
    </>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => {
        const on = value === t.key;
        return <button key={t.key} role="tab" aria-selected={on} onClick={() => onChange(t.key)} className={cx("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-medium transition-colors", on ? "border-clay text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{t.label}{t.count != null && <span className="tnum ml-1.5 text-ink-soft">{t.count}</span>}</button>;
      })}
    </div>
  );
}
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-line bg-white p-0.5">
      {options.map((o) => <button key={o.key} aria-pressed={value === o.key} onClick={() => onChange(o.key)} className={cx("h-7 rounded px-2.5 text-xs font-medium transition-colors", value === o.key ? "bg-ink text-ivory" : "text-ink-soft hover:text-ink")}>{o.label}</button>)}
    </div>
  );
}

/** Focus-trapping overlay shared by Modal and Drawer. Esc closes; focus returns to the opener. */
function Overlay({ onClose, children, side, label, width }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    el?.querySelector("[autofocus],input,textarea,select,button")?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab" && el) {
        const f = [...el.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-50 anim-fade" role="presentation">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} className={cx(side ? "anim-slide absolute inset-y-0 right-0 w-full border-l" : "anim-rise absolute left-1/2 top-[8vh] max-h-[84vh] w-[calc(100%-24px)] -translate-x-1/2 rounded-xl border", "flex flex-col overflow-hidden border-line bg-white shadow-2xl", width ?? (side ? "max-w-[560px]" : "max-w-lg"))}>{children}</div>
    </div>, document.body);
}
export function Modal({ title, onClose, children, footer, width }) {
  return <Overlay onClose={onClose} label={title} width={width}><header className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 className="font-display text-base font-semibold">{title}</h2><IconButton label="Close" icon={X} onClick={onClose} className="-mr-2" /></header><div className="overflow-y-auto px-5 py-4">{children}</div>{footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}</Overlay>;
}
export function Drawer({ title, onClose, children, actions, width }) {
  return <Overlay side onClose={onClose} label={title} width={width}><header className="flex items-center justify-between gap-2 border-b border-line px-5 py-3"><h2 className="truncate font-display text-base font-semibold">{title}</h2><div className="flex items-center gap-1">{actions}<IconButton label="Close panel" icon={X} onClick={onClose} /></div></header><div className="min-h-0 flex-1 overflow-y-auto">{children}</div></Overlay>;
}
export function Confirm({ title, body, confirm = "Confirm", danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return <Modal title={title} onClose={onClose} width="max-w-md" footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>{confirm}</Button></>}><p className="text-[13px] leading-relaxed text-ink-soft">{body}</p></Modal>;
}

/** Small dropdown menu (row actions, user menu). */
export function Menu({ trigger, items, align = "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && <div role="menu" className={cx("anim-fade absolute z-40 mt-1 min-w-44 rounded-lg border border-line bg-white p-1 shadow-xl", align === "right" ? "right-0" : "left-0")}>
        {items.filter(Boolean).map((it, i) => it.divider ? <hr key={i} className="my-1 border-line" /> : <button key={i} role="menuitem" onClick={() => { setOpen(false); it.onClick?.(); }} className={cx("flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[13px] hover:bg-ink/5", it.danger && "text-bad")}>{it.icon && <it.icon aria-hidden className="size-4 text-ink-soft" />}{it.label}{it.checked && <Check className="ml-auto size-4" />}</button>)}
      </div>}
    </div>
  );
}

/** Dense table that turns into cards on phones. cols: [{key, label, render(row), className, hideOn}] */
export function Table({ cols, rows, onRow, active, rowKey = (r) => r.id, selectable, selected, onSelect, loading, empty }) {
  if (loading && !rows?.length) return <SkeletonRows rows={8} />;
  if (!rows?.length) return empty ?? <Empty title="Nothing here yet" />;
  const all = selectable && rows.every((r) => selected?.has(rowKey(r)));
  return (
    <div className="overflow-x-auto">
      <table className="ledger">
        <thead><tr>
          {selectable && <th className="w-9"><input aria-label="Select all rows" type="checkbox" className="accent-[var(--clay)]" checked={!!all} onChange={(e) => onSelect(e.target.checked ? new Set(rows.map(rowKey)) : new Set())} /></th>}
          {cols.map((c) => <th key={c.key} className={c.className}>{c.label}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} data-active={active === rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={onRow ? "cursor-pointer" : ""}>
              {selectable && <td onClick={(e) => e.stopPropagation()}><input aria-label="Select row" type="checkbox" className="accent-[var(--clay)]" checked={!!selected?.has(rowKey(r))} onChange={(e) => { const n = new Set(selected); e.target.checked ? n.add(rowKey(r)) : n.delete(rowKey(r)); onSelect(n); }} /></td>}
              {cols.map((c) => <td key={c.key} data-label={c.label} className={c.className}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
export const Kbd = ({ children }) => <kbd className="rounded border border-line bg-ivory px-1.5 py-0.5 font-sans text-[10px] text-ink-soft">{children}</kbd>;

export function Stat({ label, value, sub, delta }) {
  return (
    <div className="min-w-0 px-4 py-3.5">
      <p className="eyebrow truncate">{label}</p>
      <p className="tnum mt-1.5 truncate font-display text-[24px] font-semibold leading-none">{value}</p>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">{delta != null && <span className={cx("font-medium", delta >= 0 ? "text-ok" : "text-bad")}>{delta >= 0 ? "+" : ""}{Math.round(delta * 100)}%</span>}{sub}</p>
    </div>
  );
}

/** Minimal SVG charts: no dependency, theme aware. */
export function LineChart({ data, x = "period", y = "revenue", height = 160, format = (v) => v }) {
  if (!data?.length) return null;
  const W = 600, H = height, pad = { l: 8, r: 8, t: 10, b: 22 };
  const max = Math.max(...data.map((d) => d[y]), 1);
  const px = (i) => pad.l + (i / Math.max(data.length - 1, 1)) * (W - pad.l - pad.r);
  const py = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const path = data.map((d, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(d[y]).toFixed(1)}`).join(" ");
  const [hover, setHover] = useState(null);
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${y} over time, peak ${format(max)}`} onMouseLeave={() => setHover(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left) / r.width * W - pad.l) / (W - pad.l - pad.r) * (data.length - 1))))); }}>
        {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={pad.l} x2={W - pad.r} y1={py(max * f)} y2={py(max * f)} stroke="var(--line)" strokeWidth="1" />)}
        <path d={`${path} L${px(data.length - 1)},${H - pad.b} L${px(0)},${H - pad.b} Z`} fill="var(--clay)" opacity="0.08" />
        <path d={path} fill="none" stroke="var(--clay)" strokeWidth="2" strokeLinejoin="round" />
        {hover != null && <><line x1={px(hover)} x2={px(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--ink)" strokeOpacity=".25" /><circle cx={px(hover)} cy={py(data[hover][y])} r="4" fill="var(--clay)" /></>}
        <text x={pad.l} y={H - 5} fontSize="10" fill="var(--ink-soft)">{data[0][x]}</text>
        <text x={W - pad.r} y={H - 5} fontSize="10" textAnchor="end" fill="var(--ink-soft)">{data.at(-1)[x]}</text>
      </svg>
      {hover != null && <figcaption className="pointer-events-none absolute right-0 top-0 rounded border border-line bg-white px-2 py-1 text-xs shadow"><span className="text-ink-soft">{data[hover][x]}</span> <b className="tnum">{format(data[hover][y])}</b></figcaption>}
    </figure>
  );
}
export function Bars({ rows, label = "label", value = "value", format = (v) => v, max }) {
  const m = max ?? Math.max(...rows.map((r) => r[value]), 1);
  return <ul className="space-y-2">{rows.map((r) => <li key={r[label]} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-[13px]"><span className="truncate text-ink-soft">{r[label]}</span><span className="h-2 overflow-hidden rounded-full bg-ink/6"><span className="block h-full rounded-full bg-clay" style={{ width: `${Math.max(2, (r[value] / m) * 100)}%` }} /></span><span className="tnum w-20 text-right">{format(r[value])}</span></li>)}</ul>;
}
