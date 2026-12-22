
import Link from "next/link";
import Image from "next/image";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import PlatformSetting from "@/models/PlatformSetting";
import PublicRestaurantSearch from "@/components/PublicRestaurantSearch";
import OrderIdTracker from "@/components/OrderIdTracker";
import { normalizeSubscriptionPlans } from "@/lib/subscription-plans";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Clock3,
  MenuSquare,
  Smartphone,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
  Zap,
  ShieldCheck,
  LayoutDashboard,
  MessageCircle,
} from "lucide-react";

export const instant = false;

const features = [
  {
    icon: MenuSquare,
    title: "Digital Menu Management",
    description:
      "Manage dishes, categories, prices and availability from one simple dashboard.",
    color: "bg-orange-50 text-orange-600",
  },
  {
    icon: ChefHat,
    title: "Smart Kitchen Management",
    description:
      "Send customer orders directly to your kitchen and keep your team organized.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Smartphone,
    title: "QR Code Ordering",
    description:
      "Let customers scan a QR code, explore your menu and order from their phones.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: BarChart3,
    title: "Business Analytics",
    description:
      "Track orders, sales and restaurant activity from one convenient dashboard.",
    color: "bg-purple-50 text-purple-600",
  },
];

const benefits = [
  {
    icon: Zap,
    title: "Easy to use",
    description: "Simple tools for your entire restaurant team.",
  },
  {
    icon: Clock3,
    title: "Save valuable time",
    description: "Spend less time managing orders manually.",
  },
  {
    icon: ShieldCheck,
    title: "Everything organized",
    description: "Keep your restaurant operations connected.",
  },
];

const orders = [
  {
    id: "#ORD-2401",
    items: "2 Burgers · 1 Fries",
    status: "Preparing",
    style: "bg-orange-50 text-orange-700",
  },
  {
    id: "#ORD-2402",
    items: "1 Pizza · 2 Drinks",
    status: "New order",
    style: "bg-blue-50 text-blue-700",
  },
  {
    id: "#ORD-2403",
    items: "3 Sandwiches",
    status: "Ready",
    style: "bg-emerald-50 text-emerald-700",
  },
];

const planFeatures = [
  "Digital menu management",
  "QR code ordering",
  "Kitchen order management",
  "Sales and order dashboard",
];

export default async function Home() {
  const auth = await getAuthUser();

  const dashboardHref =
    auth?.role === "super_admin" ? "/admin" : "/dashboard";

  const pricingHref = auth?.role === "owner"
    ? "/dashboard/subscription"
    : auth
      ? dashboardHref
      : "/signup";

  let monthlyAmount = 0;
  let subscriptionPlans = [];

  try {
    await connectDB();

    const billing = await PlatformSetting.findOne({
      key: "billing",
    })
      .select("subscriptionBaseAmount subscriptionPlans")
      .lean();

    monthlyAmount = Number(
      billing?.subscriptionBaseAmount ?? monthlyAmount
    );

    subscriptionPlans = normalizeSubscriptionPlans(
      billing?.subscriptionPlans,
      monthlyAmount
    ).filter((plan) => plan.isActive);
  } catch {
    // Keep the landing page available if billing settings are unavailable.
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf5] text-[#25251f]">

      {/* NAVBAR */}

      <header className="sticky top-0 z-50 border-b border-[#eee8df] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">

          <Link href="/" className="group flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="Tably"
              width={160}
              height={60}
              priority
              className="h-12 w-32 object-contain sm:w-45"
            />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#77766e] md:flex">
            <Link href="#find-restaurants" className="transition hover:text-[#f15a35]">
              Restaurants
            </Link>

            <Link href="#features" className="transition hover:text-[#f15a35]">
              Features
            </Link>

            <Link href="#how-it-works" className="transition hover:text-[#f15a35]">
              How it works
            </Link>

            <Link href="#pricing" className="transition hover:text-[#f15a35]">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {auth ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#25251f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#f15a35]"
              >
                Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden px-4 py-3 text-sm font-bold transition hover:text-[#f15a35] sm:block"
                >
                  Log in
                </Link>

                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[#f15a35] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#d94827]"
                >
                  Get started
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}

      <section className="relative px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="pointer-events-none absolute -right-40 top-10 h-[450px] w-[450px] rounded-full bg-orange-200/40 blur-[110px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-[350px] w-[350px] rounded-full bg-yellow-100/50 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">

          <div className="animate-fade-up">

            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-xs font-bold text-orange-700 shadow-sm sm:text-sm">
              <Sparkles size={15} className="text-orange-500" />
              The smarter way to run your restaurant
            </div>

            <h1 className="mt-7 max-w-2xl text-5xl font-black leading-[1.08] tracking-[-0.055em] sm:text-6xl lg:text-[72px]">
              Run your
              <br />
              restaurant
              <br />
              <span className="text-[#f15a35]">
                the smarter way.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-[#77766e] sm:text-lg">
              Meet Tably — your all-in-one restaurant management platform.
              Simplify QR ordering, manage kitchen operations and track
              your business from one beautiful dashboard.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">

              <Link
                href={auth ? dashboardHref : "/signup"}
                className="group inline-flex items-center gap-2 rounded-full bg-[#f15a35] px-7 py-4 font-bold text-white shadow-xl shadow-orange-200 transition hover:-translate-y-1 hover:bg-[#d94827]"
              >
                Start managing smarter
                <ArrowRight
                  size={18}
                  className="transition group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#how-it-works"
                className="rounded-full border border-[#e7dfd3] bg-white px-7 py-4 font-bold transition hover:-translate-y-1 hover:border-orange-300 hover:bg-orange-50"
              >
                Explore Tably
              </Link>

            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#77766e]">
              {["Easy setup", "Simple pricing", "Made for restaurants"].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <Check size={17} className="text-emerald-600" />
                  {item}
                </span>
              ))}
            </div>

          </div>

          {/* DASHBOARD PREVIEW */}

          <div className="relative mx-auto w-full max-w-xl animate-fade-up [animation-delay:200ms]">

            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-orange-200/60 blur-3xl" />
            <div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-green-200/50 blur-3xl" />

            <div className="relative rounded-[2rem] border border-white bg-[#eee8de] p-3 shadow-[0_35px_90px_-30px_rgba(70,45,20,.3)] sm:p-5">

              <div className="rounded-[1.5rem] bg-white p-5 sm:p-7">

                <div className="flex items-center justify-between border-b border-[#f0ece5] pb-5">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-[#99968d]">
                      RESTAURANT OVERVIEW
                    </p>
                    <h2 className="mt-2 text-xl font-black">
                      The Little Bun
                    </h2>
                  </div>

                  <span className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    Live
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">

                  <div className="rounded-2xl bg-[#fff3e8] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#89877e]">
                        Total orders
                      </p>
                      <UtensilsCrossed size={17} className="text-orange-500" />
                    </div>

                    <p className="mt-3 text-3xl font-black">28</p>

                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <TrendingUp size={14} />
                      Orders today
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#eff5e9] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#89877e]">
                        Total sales
                      </p>
                      <BarChart3 size={17} className="text-emerald-600" />
                    </div>

                    <p className="mt-3 text-3xl font-black">₹8,460</p>

                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <TrendingUp size={14} />
                      Today&apos;s revenue
                    </p>
                  </div>

                </div>

                <div className="mt-6 flex items-center justify-between">
                  <h3 className="font-black">Recent orders</h3>
                  <span className="text-xs font-semibold text-[#99968d]">
                    Kitchen activity
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {orders.map((order, index) => (
                    <div
                      key={order.id}
                      style={{ animationDelay: `${index * 150}ms` }}
                      className="animate-fade-up flex items-center justify-between gap-3 rounded-2xl border border-[#f0ece5] p-3 transition hover:-translate-y-0.5 hover:shadow-md sm:p-4"
                    >
                      <div>
                        <p className="text-sm font-black">{order.id}</p>
                        <p className="mt-1 text-xs text-[#89877e]">
                          {order.items}
                        </p>
                      </div>

                      <span className={`shrink-0 rounded-full px-3 py-2 text-[10px] font-bold sm:text-xs ${order.style}`}>
                        {order.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#25251f] p-4 text-white">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f15a35]">
                    <Zap size={20} />
                  </span>

                  <div>
                    <p className="text-xs text-white/50">
                      Everything connected
                    </p>
                    <p className="text-sm font-bold">
                      Your restaurant, running smarter.
                    </p>
                  </div>
                </div>

              </div>
            </div>

            <div className="absolute -left-5 top-20 hidden animate-float items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-xl sm:flex">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Check size={22} />
              </span>
              <div>
                <p className="text-xs text-[#89877e]">Order update</p>
                <p className="text-sm font-black">Order is ready!</p>
              </div>
            </div>

            <div className="absolute -right-3 bottom-16 hidden animate-float rounded-2xl border border-white bg-white p-4 shadow-xl [animation-delay:1.5s] sm:block">
              <p className="text-xs font-semibold text-[#89877e]">
                Today&apos;s sales
              </p>
              <p className="mt-2 flex items-center gap-2 text-xl font-black">
                ₹8,460
                <TrendingUp size={18} className="text-emerald-600" />
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ORDER TRACKER */}

      <OrderIdTracker />

      {/* RESTAURANT SEARCH */}

      <PublicRestaurantSearch />

      {/* BENEFITS */}

      <section className="border-y border-[#eee5d7] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-3">

          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex gap-4 md:border-r md:border-[#eee5d7] md:px-6 md:last:border-0">

              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-orange-50 text-[#f15a35]">
                <Icon size={21} />
              </span>

              <div>
                <h3 className="font-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#77766e]">
                  {description}
                </p>
              </div>

            </div>
          ))}

        </div>
      </section>

      {/* FEATURES */}

      <section id="features" className="px-5 py-24 sm:px-8 lg:py-32">

        <div className="mx-auto max-w-7xl">

          <div className="mx-auto max-w-2xl text-center">

            <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">
              <Sparkles size={14} />
              Everything in one place
            </span>

            <h2 className="mt-6 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              Everything your
              <br />
              <span className="text-[#f15a35]">
                restaurant needs.
              </span>
            </h2>

            <p className="mt-5 leading-7 text-[#77766e]">
              Powerful and simple tools designed to make everyday
              restaurant operations easier.
            </p>

          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {features.map(({ icon: Icon, title, description, color }, index) => (
              <article
                key={title}
                style={{ animationDelay: `${index * 100}ms` }}
                className="animate-fade-up group rounded-[1.8rem] border border-[#eee5d7] bg-white p-7 transition duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_-25px_rgba(70,45,20,.2)]"
              >

                <span className={`grid h-14 w-14 place-items-center rounded-2xl transition group-hover:rotate-[-6deg] group-hover:scale-110 ${color}`}>
                  <Icon size={25} />
                </span>

                <h3 className="mt-7 text-xl font-black tracking-tight">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#77766e]">
                  {description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-sm font-bold text-[#f15a35] transition group-hover:gap-3">
                  Built for your business
                  <ArrowRight size={16} />
                </div>

              </article>
            ))}

          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section id="how-it-works" className="bg-[#f3eee6] px-5 py-24 sm:px-8 lg:py-28">

        <div className="mx-auto max-w-7xl">

          <div className="grid items-center gap-14 lg:grid-cols-2">

            <div>

              <p className="text-sm font-black uppercase tracking-widest text-[#f15a35]">
                A better way to serve
              </p>

              <h2 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                Three simple steps.
                <br />
                <span className="text-[#f15a35]">
                  Better operations.
                </span>
              </h2>

              <p className="mt-5 max-w-lg leading-7 text-[#77766e]">
                Give your customers a smooth ordering experience and
                your team a system that keeps everything connected.
              </p>

              <div className="mt-10 space-y-8">

                {[
                  [
                    "01",
                    "Set up your restaurant",
                    "Add your dishes, categories, prices and tables.",
                  ],
                  [
                    "02",
                    "Customers scan and order",
                    "Customers scan the table QR code and explore your digital menu.",
                  ],
                  [
                    "03",
                    "Prepare, serve and track",
                    "Your kitchen receives orders and your dashboard tracks business activity.",
                  ],
                ].map(([number, title, description]) => (
                  <div key={number} className="group flex gap-5">

                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-sm font-black text-[#f15a35] shadow-sm transition group-hover:bg-[#f15a35] group-hover:text-white">
                      {number}
                    </span>

                    <div>
                      <h3 className="text-lg font-black">{title}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#77766e]">
                        {description}
                      </p>
                    </div>

                  </div>
                ))}

              </div>
            </div>

            {/* DIGITAL MENU PREVIEW */}

            <div className="relative">

              <div className="rounded-[2rem] border border-white bg-white p-5 shadow-[0_30px_80px_-30px_rgba(70,45,20,.25)] sm:p-8">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-[#99968d]">
                      CUSTOMER EXPERIENCE
                    </p>
                    <h3 className="mt-2 text-2xl font-black">
                      Digital menu
                    </h3>
                  </div>

                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#f15a35]">
                    <Smartphone size={24} />
                  </span>

                </div>

                <div className="mt-7 grid grid-cols-2 gap-4">

                  <div className="rounded-2xl bg-[#fff3e8] p-5">
                    <div className="text-3xl">🍔</div>
                    <h4 className="mt-4 font-black">Classic Burger</h4>
                    <p className="mt-2 text-sm text-[#77766e]">
                      Fresh and delicious
                    </p>
                    <p className="mt-4 font-black text-[#f15a35]">₹149</p>
                  </div>

                  <div className="rounded-2xl bg-[#eff5e9] p-5">
                    <div className="text-3xl">🍕</div>
                    <h4 className="mt-4 font-black">Cheese Pizza</h4>
                    <p className="mt-2 text-sm text-[#77766e]">
                      A cheesy favourite
                    </p>
                    <p className="mt-4 font-black text-[#f15a35]">₹199</p>
                  </div>

                </div>

                <div className="mt-5 rounded-2xl bg-[#25251f] p-5 text-white">

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white/60">
                      Order status
                    </span>

                    <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-400">
                      Preparing
                    </span>
                  </div>

                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-2/3 rounded-full bg-[#f15a35]" />
                  </div>

                  <p className="mt-3 flex items-center gap-2 text-sm font-bold">
                    <Clock3 size={16} className="text-orange-400" />
                    Your order is on its way!
                  </p>

                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* PRICING */}

      <section id="pricing" className="px-5 py-24 sm:px-8 lg:py-32">

        <div className="mx-auto max-w-7xl">

          <div className="mx-auto max-w-2xl text-center">

            <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">
              <Sparkles size={14} />
              Simple and affordable
            </span>

            <h2 className="mt-6 text-4xl font-black tracking-tight sm:text-5xl">
              Pricing that works
              <br />
              <span className="text-[#f15a35]">
                for your restaurant.
              </span>
            </h2>

            <p className="mt-5 text-[#77766e]">
              Choose the access period that works for your business.
            </p>

          </div>

          <div className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-3">

            {subscriptionPlans.map((plan) => (
              <article
                key={plan.plan}
                className={`relative flex flex-col rounded-[2rem] border bg-white p-7 transition duration-300 hover:-translate-y-2 hover:shadow-xl ${plan.isPopular
                    ? "border-[#f15a35] shadow-lg shadow-orange-100 ring-2 ring-[#f15a35]/10"
                    : "border-[#eee5d7] shadow-sm"
                  }`}
              >

                {plan.isPopular && (
                  <span className="absolute -top-3 right-6 rounded-full bg-[#f15a35] px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">
                    Most popular
                  </span>
                )}

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#99968d]">
                      {`${plan.durationDays} day${Number(plan.durationDays) === 1 ? "" : "s"} access`}
                    </p>

                    <h3 className="mt-2 text-2xl font-black capitalize">
                      {plan.plan} plan
                    </h3>
                  </div>

                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-[#f15a35]">
                    <ChefHat size={23} />
                  </span>

                </div>

                <p className="mt-8 flex items-baseline text-4xl font-black tracking-tight">
                  ₹{Number(plan.amount).toLocaleString("en-IN")}

                  <span className="ml-2 text-sm font-semibold text-[#77766e]">
                    / {plan.durationDays} days
                  </span>
                </p>

                <div className="mt-7 border-t border-[#eee5d7] pt-6">

                  <p className="mb-5 text-xs font-black uppercase tracking-widest text-[#99968d]">
                    What&apos;s included
                  </p>

                  <ul className="space-y-4 text-sm font-semibold">

                    {planFeatures.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                          <Check size={13} />
                        </span>
                        {item}
                      </li>
                    ))}

                  </ul>
                </div>

                <Link
                  href={pricingHref}
                  className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-black transition ${plan.isPopular
                      ? "bg-[#f15a35] text-white hover:bg-[#d94827]"
                      : "border border-[#eee5d7] text-[#25251f] hover:border-orange-300 hover:bg-orange-50"
                    }`}
                >
                  Get started
                  <ArrowRight size={16} />
                </Link>

              </article>
            ))}

          </div>

          {!subscriptionPlans.length && (
            <p className="mx-auto mt-8 max-w-xl text-center text-sm text-[#77766e]">
              Subscription plans are being updated. Please check back soon.
            </p>
          )}

        </div>
      </section>

      {/* FINAL CTA */}

      <section className="px-5 pb-20 sm:px-8 lg:pb-24">

        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#25251f] px-7 py-16 text-center sm:px-12 sm:py-20">

          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-green-500/10 blur-3xl" />

          <div className="relative">

            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-orange-300">
              <Sparkles size={16} />
              Your restaurant deserves better
            </span>

            <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-tight tracking-tight text-white sm:text-6xl">
              Spend less time managing.
              <br />
              <span className="text-orange-400">
                More time creating great food.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl leading-7 text-white/60">
              Simplify ordering, keep your kitchen organized and
              make every customer experience better with Tably.
            </p>

            <Link
              href={auth ? dashboardHref : "/signup"}
              className="group mt-9 inline-flex items-center rounded-full bg-[#f15a35] px-8 py-4 font-black text-white transition hover:-translate-y-1 hover:bg-[#d94827]"
            >
              Start your restaurant
              <ArrowRight
                size={18}
                className="ml-2 transition group-hover:translate-x-1"
              />
            </Link>

          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="border-t border-[#eee5d7] bg-white">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-8 sm:px-8">

          <Link href="/" className="flex items-center gap-2.5 text-xl font-black">
            <Image
              src="/logo.jpeg"
              alt="Tably"
              width={140}
              height={53}
              className="h-10 w-28 object-contain"
            />
          </Link>

          <p className="text-sm text-[#77766e]">
            Simple tools for good food and busy teams.
          </p>

          <div className="flex flex-col gap-1 text-sm font-semibold text-[#77766e]">
            <a href="mailto:axentralabsofficial@gmail.com" className="transition hover:text-[#f15a35]">
              axentralabsofficial@gmail.com
            </a>
            <a href="tel:+917665227565" className="transition hover:text-[#f15a35]">
              +91 76652 27565
            </a>
          </div>

          <div className="flex flex-wrap gap-5 text-sm font-semibold text-[#77766e]">

            <Link href="/login" className="transition hover:text-[#f15a35]">
              Login
            </Link>

            <Link href="/signup" className="transition hover:text-[#f15a35]">
              Create account
            </Link>

            <Link href="/admin/login" className="transition hover:text-[#f15a35]">
              Admin
            </Link>

          </div>
        </div>

        <div className="border-t border-[#eee5d7] py-4 text-center text-xs text-[#99968d]">
          © {new Date().getFullYear()} Tably. All rights reserved.
        </div>

      </footer>

      <a
        href="https://wa.me/917665227565"
        target="_blank"
        rel="noreferrer"
        aria-label="Contact us on WhatsApp at +91 76652 27565"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1fb95a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
      >
        <MessageCircle size={21} aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp us</span>
      </a>

    </main>
  );
}
