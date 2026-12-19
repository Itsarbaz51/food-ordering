"use client";

import Link from "next/link";
import { AlertTriangle, CreditCard, RefreshCw } from "lucide-react";
import { usePathname } from "next/navigation";
import DashboardDateSummary from "@/components/dashboard/DashboardDateSummary";

export default function SubscriptionAccessGuard({ endDate, daysLeft, role, hasSubscriptionAccess, children }) {
  const pathname = usePathname();
  const expiry = endDate ? new Date(endDate) : null;
  const expired = !hasSubscriptionAccess;
  const subscriptionPage = pathname === "/dashboard/subscription";

  if (expired && !subscriptionPage) {
    return <main className="flex min-h-screen items-center justify-center bg-[#fffaf3] px-5 py-10 lg:col-span-full"><section className="w-full max-w-md rounded-3xl border border-[#f1d3c8] bg-white p-7 text-center shadow-sm"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fff0e7] text-[#e9582a]"><AlertTriangle size={26} /></span><h1 className="mt-5 text-2xl font-black text-[#202219]">Subscription required</h1><p className="mt-2 leading-6 text-[#73746a]">Your restaurant dashboard is locked until you have an active subscription. Open the subscription page to choose a plan or contact your administrator.</p><Link href="/dashboard/subscription" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white hover:bg-[#cf4821]"><CreditCard size={17} /> View subscription plans</Link></section></main>;
  }

  return <>{role === "owner" && !expired && daysLeft !== null && daysLeft > 0 && <div className="col-span-full flex items-center gap-3 overflow-hidden border-b border-[#f0d8bd] bg-[#fff2d9] px-4 py-2 text-sm font-semibold text-[#77551b]"><div className="min-w-0 flex-1 overflow-hidden"><div className="animate-marquee flex min-w-max items-center gap-16"><span>Subscription  <span className="rounded-2xl bg-red-600 px-2 py-1 text-sm font-bold text-white">expires in {daysLeft} {daysLeft === 1 ? "day" : "days"} ({expiry.toLocaleDateString("en-IN")})</span>. Renew now to keep your dashboard active.</span><span>Subscription <span className="rounded-2xl bg-red-600 px-2 py-1 text-sm font-bold text-white">expires in {daysLeft} {daysLeft === 1 ? "day" : "days"} ({expiry.toLocaleDateString("en-IN")})</span>. Renew now to keep your dashboard active.</span><span>Subscription <span className="rounded-2xl bg-red-600 px-2 py-1 text-sm font-bold text-white">expires in {daysLeft} {daysLeft === 1 ? "day" : "days"} ({expiry.toLocaleDateString("en-IN")})</span>. Renew now to keep your dashboard active.</span><span>Subscription <span className="rounded-2xl bg-red-600 px-2 py-1 text-sm font-bold text-white">expires in {daysLeft} {daysLeft === 1 ? "day" : "days"} ({expiry.toLocaleDateString("en-IN")})</span>. Renew now to keep your dashboard active.</span></div></div><button type="button" onClick={() => window.location.reload()} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#d9b77e] bg-[#fffaf3] px-3 py-1.5 text-xs font-bold text-[#77551b] transition hover:border-[#e9582a] hover:text-[#e9582a]" title="Refresh dashboard"><RefreshCw size={14} />Refresh</button></div>}{children}</>;
}
