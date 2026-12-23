import { LayoutDashboard, Users, Briefcase, CheckSquare, Mail, Send, Filter, Workflow, LifeBuoy, ShoppingBag, BarChart3, Settings, BookOpen } from "lucide-react";

/**
 * The sidebar. Plain words first; `hint` is the one-line explanation shown on hover and in search.
 * "More tools" starts folded so the everyday screens are all you see.
 */
export const NAV = [
  { group: "Everyday", items: [
    { to: "/", label: "Home", icon: LayoutDashboard, end: true, hint: "What needs you today" },
    { to: "/contacts", label: "Contacts", icon: Users, hint: "Everyone you sell to" },
    { to: "/deals", label: "Deals", icon: Briefcase, hint: "Sales you are working on" },
    { to: "/tasks", label: "Tasks", icon: CheckSquare, hint: "Your to-do list" },
    { to: "/tickets", label: "Support", icon: LifeBuoy, hint: "Customer questions and problems" },
  ] },
  { group: "Email", items: [
    { to: "/campaigns", label: "Email campaigns", icon: Send, hint: "Send one email to many people" },
    { to: "/automations", label: "Automatic emails", icon: Workflow, hint: "Emails that send themselves" },
  ] },
  { group: "More tools", more: true, items: [
    { to: "/commerce", label: "Store insights", icon: ShoppingBag, hint: "Best customers, carts and repeat buyers" },
    { to: "/reports", label: "Reports", icon: BarChart3, hint: "Numbers and downloads" },
    { to: "/inbox", label: "Email inbox", icon: Mail, hint: "Every email sent and received" },
    { to: "/segments", label: "Customer groups", icon: Filter, hint: "Smart groups that update themselves" },
    { to: "/docs", label: "Connect your website", icon: BookOpen, hint: "Copy-and-paste setup guide" },
  ] },
  { group: "Settings", pin: true, items: [{ to: "/settings", label: "Settings", icon: Settings, hint: "Team, email, pipelines, keys" }] },
];
