import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowUpRight, ClipboardList, Store, Users } from "lucide-react";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";
import Order from "@/models/Order";
import Subscription from "@/models/Subscription";
import LogoutButton from "@/components/auth/LogoutButton";
import AdminNavigation from "@/components/admin/AdminNavigation";

export default async function AdminDashboardPage() {
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/admin/login");

  await connectDB();
  const user = await User.findById(auth.userId).select("name role isActive").lean();
  if (!user?.isActive) redirect("/admin/login");
  if (user.role !== "super_admin") redirect("/dashboard");

  const [restaurantCount, ownerCount, orderCount, activeSubscriptionCount, restaurants] = await Promise.all([
    Restaurant.countDocuments(),
    User.countDocuments({ role: "owner" }),
    Order.countDocuments(),
    Subscription.countDocuments({ status: "active", endDate: { $gt: new Date() } }),
    Restaurant.find().sort({ createdAt: -1 }).limit(8).select("name slug subscriptionStatus isActive createdAt").lean(),
  ]);

  const stats = [
    { label: "Restaurants", value: restaurantCount, icon: Store, color: "bg-[#fff0e7] text-[#e9582a]" },
    { label: "Restaurant owners", value: ownerCount, icon: Users, color: "bg-[#edf3e6] text-[#54813e]" },
    { label: "Orders placed", value: orderCount, icon: ClipboardList, color: "bg-[#fff2d9] text-[#a86c17]" },
    { label: "Active subscriptions", value: activeSubscriptionCount, icon: Activity, color: "bg-[#e9efff] text-[#4968b4]" },
  ];

  return (
    <main className="min-h-screen bg-[#fffaf3] px-5 py-7 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-black text-[#202219]"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#202219] text-white">T</span>Tably <span className="ml-1 text-sm font-semibold text-[#89877e]">/ Admin</span></Link>
          <LogoutButton admin />
        </header>
        <AdminNavigation />

        <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold uppercase tracking-[.16em] text-[#e9582a]">Platform overview</p><h1 className="mt-2 text-4xl font-black text-[#202219]">Good morning, {user.name.split(" ")[0]}</h1><p className="mt-2 text-[#73746a]">A snapshot of restaurants using Tably.</p></div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-4 py-3 text-sm font-bold">View marketing site <ArrowUpRight size={16} /></Link>
        </div>

        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <article key={label} className="rounded-2xl border border-[#eee5d7] bg-white p-5">
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${color}`}><Icon size={20} /></span>
              <p className="mt-5 text-sm font-semibold text-[#73746a]">{label}</p><p className="mt-1 text-3xl font-black text-[#202219]">{value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 overflow-hidden rounded-2xl border border-[#eee5d7] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee5d7] px-5 py-5 sm:px-7">
            <div><h2 className="text-xl font-black">Recently joined</h2><p className="mt-1 text-sm text-[#73746a]">Latest restaurant accounts on the platform.</p></div>
            <span className="rounded-full bg-[#f6f2ea] px-3 py-1.5 text-xs font-bold text-[#73746a]">{restaurantCount} total</span>
          </div>
          {restaurants.length ? (
            <div className="divide-y divide-[#f0eee9]">
              {restaurants.map((restaurant) => (
                <div key={restaurant._id.toString()} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7">
                  <div><p className="font-bold text-[#202219]">{restaurant.name}</p><p className="mt-1 text-sm text-[#89877e]">/r/{restaurant.slug}</p></div>
                  <div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${restaurant.isActive ? "bg-[#edf3e6] text-[#54813e]" : "bg-red-50 text-red-700"}`}>{restaurant.isActive ? restaurant.subscriptionStatus : "disabled"}</span><Link href={`/r/${restaurant.slug}`} target="_blank" aria-label={`Open ${restaurant.name} menu`} className="grid h-9 w-9 place-items-center rounded-xl border border-[#eee5d7] text-[#73746a] hover:bg-[#f6f2ea]"><ArrowUpRight size={16} /></Link></div>
                </div>
              ))}
            </div>
          ) : <p className="px-7 py-12 text-center text-sm text-[#89877e]">No restaurant accounts yet.</p>}
        </section>

        <p className="mt-5 text-right text-xs text-[#a09d94]">Signed in as {user.name} · {user.role}</p>
      </div>
    </main>
  );
}
