import { lazy, Suspense } from "react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import { PageHeader, SkeletonRows } from "../components/ui.jsx";
import { useAuth } from "../lib/auth.js";
import { cx } from "../lib/format.js";

const Sections = {
  general: lazy(() => import("./settings/General.jsx")), pipelines: lazy(() => import("./settings/Pipelines.jsx")), fields: lazy(() => import("./settings/Fields.jsx")),
  email: lazy(() => import("./settings/Email.jsx")), team: lazy(() => import("./settings/Team.jsx")), keys: lazy(() => import("./settings/Keys.jsx")),
  webhooks: lazy(() => import("./settings/Webhooks.jsx")), developers: lazy(() => import("./settings/Developers.jsx")), audit: lazy(() => import("./settings/Audit.jsx")), danger: lazy(() => import("./settings/Danger.jsx")),
};
const MENU = [
  { group: "Workspace", items: [["general", "General & branding"], ["pipelines", "Pipelines"], ["fields", "Fields & tags"], ["email", "Email (SMTP)"], ["team", "Team & roles"]] },
  { group: "Developers", items: [["keys", "API keys"], ["webhooks", "Webhooks"], ["developers", "Connect & docs"]] },
  { group: "Governance", items: [["audit", "Audit log"], ["danger", "Danger zone"]] },
];

export default function Settings() {
  const { tab } = useParams(); const { isAdmin, isOwner, loading } = useAuth();
  if (loading) return <SkeletonRows />;
  if (!tab) return <Navigate to="/settings/general" replace />;
  const C = Sections[tab]; if (!C) return <Navigate to="/settings/general" replace />;
  const adminOnly = ["keys", "webhooks", "developers", "audit", "email", "danger", "pipelines", "fields"];
  return (
    <>
      <PageHeader eyebrow="Workspace" title="Settings" />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Settings" className="flex gap-4 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible">{MENU.map((g) => <div key={g.group} className="shrink-0"><p className="eyebrow mb-1.5 hidden px-2 lg:block">{g.group}</p><ul className="flex gap-1 lg:block lg:space-y-0.5">{g.items.map(([k, l]) => <li key={k}><NavLink to={`/settings/${k}`} className={({ isActive }) => cx("block whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium", isActive ? "bg-ink text-ivory" : "text-ink-soft hover:bg-ink/5 hover:text-ink")}>{l}</NavLink></li>)}</ul></div>)}</nav>
        <div className="min-w-0">
          {adminOnly.includes(tab) && !isAdmin && !(tab === "pipelines" || tab === "fields") ? <p className="rounded-lg border border-line bg-white p-6 text-[13px] text-ink-soft">Only owners and admins can open this section.</p> : <Suspense fallback={<SkeletonRows />}><C owner={isOwner} admin={isAdmin} /></Suspense>}
        </div>
      </div>
    </>
  );
}
