import { useState } from "react";
import { useGet } from "../../api/api.js";
import { Badge, Card, CardHead, Empty, Select, Table, Time } from "../../components/ui.jsx";
import { Pager, usePager } from "../../components/Pager.jsx";
import { humanize } from "../../lib/format.js";

const summary = (a) => { const x = a.after ?? a.changes ?? {}; const parts = Object.entries(x).slice(0, 3).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v).slice(0, 40) : String(v).slice(0, 40)}`); return parts.join(" · "); };
export default function Audit() {
  const [entity, setEntity] = useState(""); const pager = usePager(entity);
  const q = useGet("/developers/audit", { limit: 30, cursor: pager.cursor, ...(entity && { entity }) }, { tag: "Audit" });
  return <Card><CardHead title="Audit log" sub="Who changed what, kept for every sensitive action." action={<div className="w-44"><Select aria-label="Filter by area" value={entity} onChange={(e) => setEntity(e.target.value)}><option value="">All areas</option>{["contacts", "deals", "users", "keys", "webhooks", "settings", "segments", "automations", "tickets", "reports"].map((x) => <option key={x} value={x}>{humanize(x)}</option>)}</Select></div>} />
    <Table loading={q.isLoading} rows={q.data?.data} empty={<Empty title="Nothing recorded" />} cols={[{ key: "t", label: "When", render: (a) => <Time value={a.createdAt ?? a.at} /> }, { key: "w", label: "Who", render: (a) => a.actor?.name ?? a.actor?.kind ?? "System" }, { key: "a", label: "Action", render: (a) => <Badge tone={a.action === "delete" ? "bad" : "neutral"}>{humanize(a.action)}</Badge> }, { key: "e", label: "Area", render: (a) => humanize(a.entity) }, { key: "d", label: "Detail", className: "max-w-xs", render: (a) => <span className="line-clamp-1 text-xs text-ink-soft">{summary(a)}</span> }]} />
    <Pager pager={pager} nextCursor={q.data?.nextCursor} loading={q.isFetching} /></Card>;
}
