"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ChefHat, ClipboardList, CreditCard, LayoutDashboard, Receipt, Settings, Sparkles, Table2, Users, Utensils, UserRound } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";

const ownerLinks = [
  ["/dashboard", "Overview", LayoutDashboard, "overview"], ["/dashboard/menu", "Menu", Utensils, "menu"],
  ["/dashboard/tables", "Tables", Table2, "tables"], ["/dashboard/kitchen", "Kitchen orders", ClipboardList, "kitchen"],
  ["/dashboard/orders", "Order history", ClipboardList, "orders"], ["/dashboard/payments", "Payments", CreditCard, "payments"],
  ["/dashboard/customers", "Customers", Users, "customers"], ["/dashboard/reports", "Reports", BarChart3, "reports"], ["/dashboard/staff", "Staff", UserRound, "team"],
  ["/dashboard/expenses", "Expenses", Receipt, "expenses"],
  ["/dashboard/activity", "Activity logs", ClipboardList, null],
  ["/dashboard/profile", "My profile", UserRound, null],
  ["/dashboard/subscription", "Subscription", Sparkles, null], ["/dashboard/settings", "Restaurant settings", Settings, null],
];

const staffLinks = [["/dashboard", "Overview", LayoutDashboard, "overview"], ["/dashboard/menu", "Menu", Utensils, "menu"], ["/dashboard/kitchen", "Kitchen orders", ClipboardList, "kitchen"], ["/dashboard/orders", "Order history", ClipboardList, "orders"], ["/dashboard/payments", "Payments", CreditCard, "payments"], ["/dashboard/customers", "Customers", Users, "customers"], ["/dashboard/tables", "Tables", Table2, "tables"], ["/dashboard/reports", "Reports", BarChart3, "reports"], ["/dashboard/expenses", "Expenses", Receipt, "expenses"], ["/dashboard/staff", "Staff", UserRound, "team"]];

export default function DashboardSidebar({ role, permissions = [] }) {
  const pathname = usePathname();
  const links = role === "owner"
    ? ownerLinks
    : role === "manager"
      ? ownerLinks.filter(([href]) => !["/dashboard/settings", "/dashboard/activity", "/dashboard/profile"].includes(href))
      : role === "cashier"
        ? [...staffLinks, ["/dashboard/customers", "Customers", Users], ["/dashboard/payments", "Payments", CreditCard]]
        : staffLinks;

  const visibleLinks = links.filter(([, , , permission]) => role === "owner" || (permission === "overview" ? role === "manager" : !permission || permissions.includes(permission) || (permission === "team" && permissions.includes("staff"))));
  return <aside className="border-b border-[#eee5d7] bg-white p-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-5">
    <Link href="/dashboard" className="flex items-center gap-2 px-2 py-2 text-lg font-black text-[#202219]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9582a] text-white"><ChefHat size={19} /></span>Tably</Link>
    <nav className="mt-5 flex gap-2 overflow-x-auto lg:flex-col">{visibleLinks.map(([href, label, Icon]) => { const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`); return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-[#fff0e7] text-[#c94724]" : "text-[#66685e] hover:bg-[#fff0e7] hover:text-[#c94724]"}`}><Icon size={17} /> {label}</Link>; })}</nav>
    <div className="mt-8 hidden rounded-2xl bg-[#f6f2ea] p-4 lg:block"><p className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Need a hand?</p><p className="mt-2 text-sm leading-5 text-[#56584e]">Manage your menu and orders from one place.</p></div>
    <div className="mt-5 border-t border-[#eee5d7] pt-5">
      <LogoutButton />
    </div>
  </aside>;
}
