import { lazy, Suspense } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import { SkeletonRows } from "./components/ui.jsx";
import { Login, Register, AcceptInvite } from "./pages/Auth.jsx";

const page = (loader) => lazy(loader);
const Dashboard = page(() => import("./pages/Dashboard.jsx"));
const Contacts = page(() => import("./pages/Contacts.jsx"));
const ContactProfile = page(() => import("./pages/ContactProfile.jsx"));
const Deals = page(() => import("./pages/Deals.jsx"));
const Tasks = page(() => import("./pages/Tasks.jsx"));
const Inbox = page(() => import("./pages/Inbox.jsx"));
const Campaigns = page(() => import("./pages/Campaigns.jsx"));
const Segments = page(() => import("./pages/Segments.jsx"));
const Automations = page(() => import("./pages/Automations.jsx"));
const Tickets = page(() => import("./pages/Tickets.jsx"));
const Commerce = page(() => import("./pages/Commerce.jsx"));
const Reports = page(() => import("./pages/Reports.jsx"));
const DevGuide = page(() => import("./pages/DevGuide.jsx"));
const Settings = page(() => import("./pages/Settings.jsx"));

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/accept-invite" element={<AcceptInvite />} />
      <Route element={<AppLayout />}>
        {[["/", Dashboard], ["/contacts", Contacts], ["/contacts/:id", ContactProfile], ["/deals", Deals], ["/tasks", Tasks], ["/inbox", Inbox], ["/campaigns", Campaigns], ["/segments", Segments], ["/automations", Automations], ["/tickets", Tickets], ["/tickets/:id", Tickets], ["/commerce", Commerce], ["/reports", Reports], ["/docs", DevGuide], ["/settings", Settings], ["/settings/:tab", Settings]].map(([path, C]) => (
          <Route key={path} path={path} element={<Suspense fallback={<SkeletonRows rows={8} />}><C /></Suspense>} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
