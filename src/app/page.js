import Link from "next/link";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import PlatformSetting from "@/models/PlatformSetting";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Clock3,
  MenuSquare,
  Smartphone,
} from "lucide-react";

export const instant = false;

const features = [
  {
    icon: MenuSquare,
    title: "Your menu, always current",
    description: "Manage dishes, categories, prices, and availability from one simple dashboard.",
  },
  {
    icon: ChefHat,
    title: "Orders reach the kitchen",
    description: "Keep every order number and preparation status visible to your team.",
  },
  {
    icon: Smartphone,
    title: "Customers stay in the loop",
    description: "Customers can follow their order on mobile and see when it is ready for pickup.",
  },
  {
    icon: BarChart3,
    title: "Know how business is doing",
    description: "See your orders and sales in one place as your restaurant grows.",
  },
];

export default async function Home() {
  const auth = await getAuthUser();
  const dashboardHref = auth?.role === "super_admin" ? "/admin" : "/dashboard";
  let monthlyAmount = 299;
  try {
    await connectDB();
    const billing = await PlatformSetting.findOne({ key: "billing" }).select("subscriptionBaseAmount").lean();
    monthlyAmount = Number(billing?.subscriptionBaseAmount ?? monthlyAmount);
  } catch {
    // Keep the public landing page available when billing settings are not configured yet.
  }
  
  return (
    <main className="overflow-hidden bg-[#fffaf3] text-[#202219]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e9582a] text-white">
            <ChefHat size={21} />
          </span>
          Tably
        </Link>
        <nav className="flex items-center gap-3 text-sm font-semibold">
          {auth ? (
            <Link href={dashboardHref} className="rounded-full bg-[#e9582a] px-5 py-3 text-white transition hover:bg-[#cf4821]">
              Dashboard <ArrowRight className="ml-1 inline" size={16} />
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 hover:bg-black/5">Log in</Link>
              <Link href="/signup" className="rounded-full bg-[#202219] px-5 py-3 text-white transition hover:bg-[#3c3e31]">
                Start free <ArrowRight className="ml-1 inline" size={16} />
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:pb-28 lg:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#f0d8bd] bg-white px-4 py-2 text-sm font-semibold text-[#9d4a25]">
            <span className="h-2 w-2 rounded-full bg-[#e9582a]" /> Made for independent restaurants
          </p>
          <h1 className="mt-7 max-w-2xl text-5xl font-black leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Less order chaos. <span className="text-[#e9582a]">More time</span> for your food.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#64665b]">
            A simple ordering and restaurant management system for cafes, fast-food shops, and local favourites.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="rounded-full bg-[#e9582a] px-7 py-4 font-bold text-white shadow-lg shadow-[#e9582a]/20 transition hover:-translate-y-0.5 hover:bg-[#cf4821]">
              Create your restaurant <ArrowRight className="ml-2 inline" size={17} />
            </Link>
            <Link href="/login" className="rounded-full border border-[#ded9cf] bg-white px-7 py-4 font-bold transition hover:bg-[#f6f0e7]">
              Restaurant login
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-2 text-sm text-[#73746a]">
            <Check size={17} className="text-[#32825a]" /> Set up your menu and start taking orders
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -right-12 -top-10 h-48 w-48 rounded-full bg-[#f5c263]/40 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-[#f2a28a]/40 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white bg-[#f0e9dc] p-4 shadow-[0_30px_90px_-35px_rgba(59,45,29,.45)] sm:p-6">
            <div className="rounded-[1.5rem] bg-white p-5 sm:p-7">
              <div className="flex items-center justify-between border-b border-[#eeeae2] pb-5">
                <div>
                  <p className="text-sm text-[#77796e]">Today at</p>
                  <h2 className="text-xl font-black">The Little Bun</h2>
                </div>
                <span className="rounded-full bg-[#e8f5ed] px-3 py-1.5 text-xs font-bold text-[#32825a]">Open</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#fff5eb] p-4">
                  <p className="text-xs font-semibold text-[#89877e]">Orders today</p>
                  <p className="mt-2 text-3xl font-black">28</p>
                  <p className="mt-1 text-xs font-semibold text-[#32825a]">Kitchen is moving</p>
                </div>
                <div className="rounded-2xl bg-[#f0f4e9] p-4">
                  <p className="text-xs font-semibold text-[#89877e]">Sales today</p>
                  <p className="mt-2 text-3xl font-black">₹8,460</p>
                  <p className="mt-1 text-xs font-semibold text-[#32825a]">All in one view</p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <h3 className="font-bold">Kitchen orders</h3>
                <span className="text-xs font-semibold text-[#89877e]">Live updates</span>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  ["#ORD-2401", "Preparing", "bg-[#fff1da] text-[#a25d12]"],
                  ["#ORD-2399", "Ready", "bg-[#e8f5ed] text-[#32825a]"],
                  ["#ORD-2398", "New order", "bg-[#fce9e5] text-[#bd4d31]"],
                ].map(([number, status, style]) => (
                  <div key={number} className="flex items-center justify-between rounded-xl border border-[#f0eee9] px-4 py-3">
                    <span className="text-sm font-bold">{number}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${style}`}>{status}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -left-5 top-1/2 hidden -translate-y-1/2 items-center gap-3 rounded-2xl bg-[#202219] px-4 py-3 text-white shadow-xl sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9582a]"><Clock3 size={18} /></span>
              <div><p className="text-xs text-white/60">Customer update</p><p className="text-sm font-bold">Order ready!</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#eee5d7] bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 sm:px-8">
          {[
            ["Built for small teams", "Simple enough to use during a busy shift"],
            ["One clear order flow", "Menu, checkout, kitchen, and pickup status"],
            ["Straightforward pricing", "One affordable plan, no confusing tiers"],
          ].map(([title, body]) => (
            <div key={title} className="sm:border-r sm:border-[#eee5d7] sm:px-5 last:border-0">
              <p className="font-bold">{title}</p><p className="mt-1 text-sm text-[#77796e]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[.18em] text-[#e9582a]">Everything in sync</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">A calmer way to run the counter</h2>
          <p className="mt-4 text-[#73746a]">Give your team the tools they need without adding complexity to the shift.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-3xl border border-[#eee5d7] bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#553c1e]/5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff0e7] text-[#e9582a]"><Icon size={22} /></span>
              <h3 className="mt-5 text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#73746a]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-[#202219] px-5 py-20 text-white sm:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_.8fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[.18em] text-[#ffad8f]">Simple monthly plan</p>
            <h2 className="mt-4 max-w-xl text-4xl font-black leading-tight sm:text-5xl">Good software should fit a small restaurant budget.</h2>
            <p className="mt-4 max-w-lg text-white/65">Start with the tools to manage your menu, receive orders, and keep customers updated.</p>
          </div>
          <div className="rounded-[2rem] bg-[#fffaf3] p-7 text-[#202219] sm:p-9">
            <p className="font-bold text-[#73746a]">Restaurant plan</p>
            <p className="mt-3 flex items-baseline text-5xl font-black">₹{monthlyAmount.toLocaleString("en-IN")}<span className="ml-2 text-base font-semibold text-[#73746a]">/ month</span></p>
            <ul className="mt-6 space-y-3 text-sm font-semibold">
              {["Restaurant menu and product management", "Kitchen order screen and status updates", "Customer order tracking", "Sales and order overview"].map((item) => (
                <li key={item} className="flex items-center gap-2"><Check size={17} className="shrink-0 text-[#32825a]" />{item}</li>
              ))}
            </ul>
            <Link href="/signup" className="mt-8 block rounded-full bg-[#e9582a] px-6 py-4 text-center font-bold text-white transition hover:bg-[#cf4821]">Get started <ArrowRight className="ml-1 inline" size={17} /></Link>
            <p className="mt-3 text-center text-xs text-[#89877e]">Create your restaurant account in a few minutes</p>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-7 text-sm text-[#73746a] sm:px-8">
        <Link href="/" className="font-black text-[#202219]">Tably</Link>
        <p>Simple tools for good food and busy teams.</p>
        <div className="flex gap-5"><Link href="/login" className="hover:text-[#202219]">Log in</Link><Link href="/signup" className="hover:text-[#202219]">Create account</Link><Link href="/admin/login" className="hover:text-[#202219]">Admin</Link></div>
      </footer>
    </main>
  );
}
