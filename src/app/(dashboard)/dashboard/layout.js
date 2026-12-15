import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Link from "next/link";
import { ChefHat, ClipboardList, CreditCard, LayoutDashboard, Receipt, Settings, Users, Utensils, BarChart3, Sparkles, Table2 } from "lucide-react";

export default async function DashboardLayout({ children }) {
  const auth = await getAuthUser();

  if (!auth) {
    redirect("/login");
  }

  await connectDB();

  const user = await User.findById(auth.userId)
    .select("_id isActive role restaurantId");

  if (!user || !user.isActive) {
    redirect("/login");
  }

  if (user.role === "super_admin") {
    redirect("/admin");
  }

  if (!user.restaurantId) {
    redirect("/login");
  }

  const ownerLinks = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/menu", label: "Menu", icon: Utensils },
    { href: "/dashboard/tables", label: "Tables", icon: Table2 },
    { href: "/dashboard/kitchen", label: "Kitchen orders", icon: ClipboardList },
    { href: "/dashboard/orders", label: "Order history", icon: ClipboardList },
    { href: "/dashboard/customers", label: "Customers", icon: Users },
    { href: "/dashboard/team", label: "Team", icon: Users },
    { href: "/dashboard/expenses", label: "Expenses", icon: Receipt },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
    { href: "/dashboard/subscription", label: "Subscription", icon: Sparkles },
    { href: "/dashboard/settings", label: "Restaurant settings", icon: Settings },
  ];
  const staffLinks = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/kitchen", label: "Kitchen orders", icon: ClipboardList },
    { href: "/dashboard/orders", label: "Order history", icon: ClipboardList },
  ];
  const links = user.role === "owner"
    ? ownerLinks
    : user.role === "manager"
      ? ownerLinks.filter((item) => !["/dashboard/settings", "/dashboard/subscription"].includes(item.href))
    : user.role === "cashier"
      ? [...staffLinks, { href: "/dashboard/customers", label: "Customers", icon: Users }, { href: "/dashboard/payments", label: "Payments", icon: CreditCard }]
      : staffLinks;

  return (
    <div className="min-h-screen bg-[#fffaf3] lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-[#eee5d7] bg-white p-4 lg:min-h-screen lg:border-b-0 lg:border-r lg:p-5">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 py-2 text-lg font-black text-[#202219]">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9582a] text-white"><ChefHat size={19} /></span>
          Tably
        </Link>
        <nav className="mt-5 flex gap-2 overflow-x-auto lg:flex-col">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#66685e] transition hover:bg-[#fff0e7] hover:text-[#c94724]">
              <Icon size={17} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 hidden rounded-2xl bg-[#f6f2ea] p-4 lg:block">
          <p className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Need a hand?</p>
          <p className="mt-2 text-sm leading-5 text-[#56584e]">Manage your menu and orders from one place.</p>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
