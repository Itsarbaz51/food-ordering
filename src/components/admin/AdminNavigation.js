import Link from "next/link";
import { Activity, Building2, ClipboardList, CreditCard, Users } from "lucide-react";

const links = [
  ["/admin", "Overview", Activity],
  ["/admin/restaurants", "Restaurants", Building2],
  ["/admin/users", "Users", Users],
  ["/admin/subscriptions", "Subscriptions", CreditCard],
  ["/admin/orders", "Orders", ClipboardList],
];

export default function AdminNavigation() {
  return <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-[#eee5d7] pb-4">{links.map(([href, label, Icon]) => <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#eee5d7] bg-white px-3.5 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#fff0e7]"><Icon size={16} />{label}</Link>)}</nav>;
}
