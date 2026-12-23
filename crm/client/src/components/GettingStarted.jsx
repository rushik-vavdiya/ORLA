import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ArrowRight, X } from "lucide-react";
import { Card, CardHead, Skeleton } from "./ui.jsx";
import { cx } from "../lib/format.js";

const KEY = "crm.setup.dismissed";

/** Short checklist with live done-flags. Disappears once everything is done or the person closes it. */
export function GettingStarted({ data }) {
  const [hidden, setHidden] = useState(() => localStorage.getItem(KEY) === "1");
  if (!data) return <Card><div className="space-y-3 p-4"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3" /><Skeleton className="h-3" /></div></Card>;
  const done = data.setupDone, total = data.setup.length;
  if (hidden || done === total) return null;
  const next = data.setup.find((s) => !s.done);
  return (
    <Card>
      <CardHead title="Get set up" sub={`${done} of ${total} done`} action={<button aria-label="Hide setup guide" onClick={() => { localStorage.setItem(KEY, "1"); setHidden(true); }} className="grid size-7 place-items-center rounded text-ink-soft hover:bg-ink/5"><X className="size-4" /></button>} />
      <div className="px-4 pt-3"><div role="progressbar" aria-valuenow={done} aria-valuemax={total} aria-label="Setup progress" className="h-1.5 overflow-hidden rounded-full bg-ink/8"><div className="h-full rounded-full bg-clay transition-all" style={{ width: `${(done / total) * 100}%` }} /></div></div>
      <ol className="p-2">
        {data.setup.map((s) => {
          const isNext = s === next;
          return (
            <li key={s.key} className={cx("rounded-lg px-2 py-2", isNext && "bg-clay/8")}>
              <div className="flex items-start gap-2.5">
                <span aria-hidden className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[11px]", s.done ? "border-ok bg-ok text-white" : isNext ? "border-clay text-clay" : "border-line text-transparent")}>{s.done ? <Check className="size-3" /> : "·"}</span>
                <div className="min-w-0 flex-1">
                  <p className={cx("text-[13px] font-medium", s.done && "text-ink-soft line-through decoration-ink/30")}>{s.title}<span className="sr-only">{s.done ? " (done)" : " (to do)"}</span></p>
                  {isNext && <><p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{s.body}</p><Link to={s.to} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-clay hover:underline">{s.cta} <ArrowRight className="size-3" /></Link></>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

const DOT = { bad: "bg-bad", warn: "bg-warn", money: "bg-ok", info: "bg-ink-soft" };

/** What needs a person today, in plain words, each with a button that goes to the fix. */
export function NeedsAttention({ data, money }) {
  return (
    <Card className="lg:col-span-2">
      <CardHead title="Needs your attention" sub="Plain-language to-do list built from your live data" />
      {!data ? <div className="space-y-3 p-4"><Skeleton /><Skeleton /><Skeleton /></div> : !data.attention.length ? (
        <div className="p-8 text-center"><p className="font-editorial text-2xl">All clear</p><p className="mt-1 text-[13px] text-ink-soft">Nothing is overdue, cold or waiting. Nice work.</p></div>
      ) : (
        <ul className="divide-y divide-line">
          {data.attention.map((a) => (
            <li key={a.key}>
              <Link to={a.to} className="group flex items-center gap-3 px-4 py-3 hover:bg-ink/[0.03]">
                <span aria-hidden className={cx("size-2 shrink-0 rounded-full", DOT[a.tone])} />
                <span className="tnum w-9 shrink-0 text-right font-editorial text-2xl leading-none">{a.count}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{a.title}{a.value ? <span className="ml-2 font-normal text-ink-soft">worth {money(a.value)}</span> : null}</span>
                  <span className="block truncate text-xs text-ink-soft">{a.body}</span>
                </span>
                <span className="hidden shrink-0 items-center gap-1 text-xs font-medium text-clay group-hover:underline sm:inline-flex">{a.cta}<ArrowRight className="size-3" /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
