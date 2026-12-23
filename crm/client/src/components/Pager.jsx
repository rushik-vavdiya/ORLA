import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui.jsx";

/** Cursor pagination as a stack: Next pushes the server's nextCursor, Previous pops. Resets when `resetKey` changes. */
export function usePager(resetKey) {
  const [state, set] = useState({ key: resetKey, stack: [undefined] });
  const stack = state.key === resetKey ? state.stack : [undefined];
  return {
    cursor: stack.at(-1), page: stack.length,
    next: (c) => set({ key: resetKey, stack: [...stack, c] }),
    prev: () => set({ key: resetKey, stack: stack.slice(0, -1) }),
  };
}
export function Pager({ pager, nextCursor, count, loading }) {
  if (pager.page === 1 && !nextCursor) return count != null ? <p className="px-4 py-3 text-xs text-ink-soft">{count} {count === 1 ? "result" : "results"}</p> : null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between border-t border-line px-4 py-2.5">
      <span className="text-xs text-ink-soft">Page {pager.page}</span>
      <div className="flex gap-1.5"><Button size="sm" icon={ChevronLeft} disabled={pager.page === 1 || loading} onClick={pager.prev}>Previous</Button><Button size="sm" disabled={!nextCursor || loading} onClick={() => pager.next(nextCursor)}>Next<ChevronRight className="size-4" /></Button></div>
    </nav>
  );
}
