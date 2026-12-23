import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { closeDrawer } from "../store/index.js";
import { useGet } from "../api/api.js";
import { Badge, Button, Drawer, Skeleton, Tag, Time } from "./ui.jsx";
import { fullName, money, humanize } from "../lib/format.js";
import DealForm from "./DealForm.jsx";

function ContactQuick({ id, onOpen }) {
  const { data, isLoading } = useGet(`/contacts/${id}`, undefined, { tag: "Contact" });
  const c = data?.data;
  if (isLoading || !c) return <div className="space-y-3 p-5"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4" /><Skeleton className="h-4 w-2/3" /></div>;
  const rows = [["Email", c.email], ["Phone", c.phone], ["City", [c.city, c.country].filter(Boolean).join(", ")], ["Source", c.source], ["Lead score", c.leadScore], ["Lifetime value", money(c.lifetimeValue)], ["Orders", c.orderCount], ["Last activity", <Time key="t" value={c.lastActivityAt} />]];
  return (
    <div className="space-y-5 p-5">
      <div><h3 className="font-editorial text-3xl">{fullName(c)}</h3><div className="mt-2 flex flex-wrap gap-1.5"><Badge tone="clay">{humanize(c.lifecycleStage)}</Badge>{c.unsubscribed && <Badge tone="warn">Unsubscribed</Badge>}{c.consent?.marketing && <Badge tone="ok">Marketing consent</Badge>}</div></div>
      <dl className="divide-y divide-line rounded-lg border border-line text-[13px]">{rows.filter(([, v]) => v !== undefined && v !== "" && v !== null).map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-3 py-2"><dt className="text-ink-soft">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
      {c.tags?.length > 0 && <div className="flex flex-wrap gap-1.5">{c.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>}
      <Button variant="primary" icon={ExternalLink} onClick={onOpen}>Open full profile</Button>
    </div>
  );
}

/** The right-hand detail panel: opened from lists with dispatch(openDrawer({kind, id})). */
export default function DetailDrawer() {
  const d = useSelector((s) => s.ui.drawer);
  const dispatch = useDispatch(); const nav = useNavigate();
  if (!d) return null;
  const close = () => dispatch(closeDrawer());
  if (d.kind === "contact") return <Drawer title="Contact" onClose={close}><ContactQuick id={d.id} onOpen={() => { close(); nav(`/contacts/${d.id}`); }} /></Drawer>;
  if (d.kind === "deal") return <Drawer title={d.id ? "Deal" : "New deal"} onClose={close}><DealForm id={d.id} defaults={d.defaults} onDone={close} /></Drawer>;
  return null;
}
