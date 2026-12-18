import Link from "next/link";
import { Activity, Building2, ClipboardList, CreditCard, Mail, UserRound } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";

const links = [
  ["/admin", "Overview", Activity],
  ["/admin/restaurants", "Restaurants", Building2],
  ["/admin/subscriptions", "Subscriptions", CreditCard],
  ["/admin/orders", "Orders", ClipboardList],
  ["/admin/reminder-logs", "Reminder logs", Mail],
  ["/admin/profile", "Profile", UserRound],
];

export default function AdminNavigation() {
  return <>
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Link href="/" className="flex items-center gap-2 text-xl font-black text-[#202219]"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#202219] text-white">T</span>Tably <span className="ml-1 text-sm font-semibold text-[#89877e]">/ Admin</span></Link>
    </header>
    <nav className="mt-6 flex w-full flex-wrap gap-2 border-b border-[#eee5d7] pb-4">{links.map(([href, label, Icon]) => <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#eee5d7] bg-white px-3.5 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#fff0e7]"><Icon size={16} />{label}</Link>)}<span className="ml-auto"><LogoutButton admin /></span></nav>
  </>;
}
