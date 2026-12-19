import Link from "next/link";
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
} from "lucide-react";

export const instant = false;

const features = [
  {
    icon: MenuSquare,
    title: "A menu that manages itself",
    description:
      "Update dishes, categories, prices, and availability instantly. No printed menus. No confusion.",
    color: "bg-orange-100 text-orange-600",
  },
  {
    icon: ChefHat,
    title: "From table to kitchen",
    description:
      "Every order reaches your kitchen screen instantly. Your team knows exactly what to prepare.",
    color: "bg-green-100 text-green-700",
  },
  {
    icon: Smartphone,
    title: "Ordering made effortless",
    description:
      "Customers scan a QR code, explore your menu, and order right from their own phone.",
    color: "bg-blue-100 text-blue-700",
  },
  {
    icon: BarChart3,
    title: "Your business at a glance",
    description:
      "Track daily orders, sales, and business performance from one beautiful dashboard.",
    color: "bg-purple-100 text-purple-700",
  },
];

const benefits = [
  {
    title: "Made for busy restaurants",
    description: "Simple tools your entire team can use.",
  },
  {
    title: "Orders stay organized",
    description: "From customer ordering to kitchen preparation.",
  },
  {
    title: "Pricing that makes sense",
    description: "Powerful features without expensive software.",
  },
];

const orders = [
  {
    id: "#ORD-2401",
    items: "2 Burgers · 1 Fries",
    status: "Preparing",
    style: "bg-orange-100 text-orange-700",
  },
  {
    id: "#ORD-2402",
    items: "1 Pizza · 2 Drinks",
    status: "New order",
    style: "bg-red-100 text-red-700",
  },
  {
    id: "#ORD-2403",
    items: "3 Sandwiches",
    status: "Ready",
    style: "bg-green-100 text-green-700",
  },
];

export default async function Home() {
  const auth = await getAuthUser();

  const dashboardHref = auth?.role === "super_admin" ? "/admin" : "/dashboard";
  const pricingHref = auth?.role === "owner" ? "/dashboard/subscription" : auth ? dashboardHref : "/signup";

  let monthlyAmount = 0;
  let subscriptionPlans = [];

  try {
    await connectDB();

    const billing = await PlatformSetting.findOne({
      key: "billing",
    })
      .select("subscriptionBaseAmount subscriptionPlans")
      .lean();

    monthlyAmount = Number(billing?.subscriptionBaseAmount ?? monthlyAmount);
    subscriptionPlans = normalizeSubscriptionPlans(billing?.subscriptionPlans, monthlyAmount)
      .filter((plan) => plan.isActive);
  } catch {
    // Keep the landing page available if billing settings are unavailable.
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf4] text-[#25251f]">
      {/* NAVBAR */}

      <header className="sticky top-0 z-50 border-b border-orange-100/70 bg-[#fffaf4]/90 backdrop-blur-xl">
        <div className="mx-auto flex  items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f15a35] text-white shadow-lg shadow-orange-200 transition duration-300 group-hover:rotate-[-8deg] group-hover:scale-110">
              <ChefHat size={23} />
            </span>

            <span className="text-2xl font-black tracking-tight">
              Tably<span className="text-[#f15a35]">.</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#6b6b61] md:flex">
            <Link href="#find-restaurants" className="transition hover:text-[#f15a35]">
              Restaurants
            </Link>
            <Link href="#features" className="transition hover:text-[#f15a35]">
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="transition hover:text-[#f15a35]"
            >
              How it works
            </Link>
            <Link href="#pricing" className="transition hover:text-[#f15a35]">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            {auth ? (
              <Link
                href={dashboardHref}
                className="rounded-full bg-[#25251f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#f15a35]"
              >
                Dashboard <ArrowRight className="ml-1 inline" size={15} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-full px-4 py-3 text-sm font-bold transition hover:text-[#f15a35] sm:block"
                >
                  Log in
                </Link>

                <Link
                  href="/signup"
                  className="rounded-full bg-[#f15a35] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#d94827]"
                >
                  Get started <ArrowRight className="ml-1 inline" size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}

      <section className="relative mx-auto  px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:pb-28">
        <div className="pointer-events-none absolute -right-40 top-10 h-[450px] w-[450px] animate-blob rounded-full bg-orange-200/40 blur-[100px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-[350px] w-[350px] animate-blob rounded-full bg-yellow-200/30 blur-[100px] [animation-delay:3s]" />

        <div className="relative grid items-center gap-16 lg:grid-cols-2">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-xs font-bold text-orange-700 shadow-sm sm:text-sm">
              <Sparkles size={15} className="text-orange-500" />
              The smarter way to run your restaurant
            </div>

            <h1 className="mt-7 max-w-2xl text-5xl font-black leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-[76px]">
              Great food.
              <br />
              <span className="text-[#f15a35]">Smooth orders.</span>
              <br />
              Happy customers.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-[#74746a] sm:text-lg">
              Meet Tably. The simple restaurant management platform that turns
              QR ordering, kitchen operations, and sales tracking into one
              seamless experience.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href={auth ? dashboardHref : "/signup"}
                className="group rounded-full bg-[#f15a35] px-7 py-4 font-bold text-white shadow-xl shadow-orange-200 transition duration-300 hover:-translate-y-1 hover:bg-[#d94827]"
              >
                Start managing smarter
                <ArrowRight
                  size={18}
                  className="ml-2 inline transition group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#how-it-works"
                className="rounded-full border border-[#e7dfd3] bg-white px-7 py-4 font-bold transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:bg-orange-50"
              >
                See how it works
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#74746a]">
              <span className="flex items-center gap-2">
                <Check size={17} className="text-green-600" />
                Easy setup
              </span>
              <span className="flex items-center gap-2">
                <Check size={17} className="text-green-600" />
                Affordable pricing
              </span>
              <span className="flex items-center gap-2">
                <Check size={17} className="text-green-600" />
                Built for small teams
              </span>
            </div>
          </div>

          {/* ANIMATED DASHBOARD */}

          <div className="relative mx-auto w-full max-w-xl animate-fade-up [animation-delay:200ms]">
            <div className="absolute -right-8 -top-8 h-36 w-36 animate-blob rounded-full bg-orange-200/60 blur-3xl" />
            <div className="absolute -bottom-8 -left-8 h-36 w-36 animate-blob rounded-full bg-green-200/50 blur-3xl [animation-delay:2s]" />

            <div className="animate-float relative rounded-[2rem] border border-white bg-[#f0e8db] p-3 shadow-[0_40px_100px_-35px_rgba(70,45,20,.35)] sm:p-5">
              <div className="rounded-[1.6rem] bg-white p-5 sm:p-7">
                <div className="flex items-center justify-between border-b border-[#f0ece5] pb-5">
                  <div>
                    <p className="text-xs font-semibold text-[#8a897e]">
                      RESTAURANT DASHBOARD
                    </p>
                    <h2 className="mt-2 text-xl font-black">The Little Bun</h2>
                  </div>

                  <span className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-xs font-bold text-green-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                    Live
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#fff3e8] p-4 transition duration-300 hover:scale-[1.03]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#8a897e]">
                        Total orders
                      </p>
                      <UtensilsCrossed size={17} className="text-orange-500" />
                    </div>

                    <p className="mt-3 text-3xl font-black">28</p>

                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-green-700">
                      <TrendingUp size={14} />
                      Orders today
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#eff5e9] p-4 transition duration-300 hover:scale-[1.03]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#8a897e]">
                        Total sales
                      </p>
                      <BarChart3 size={17} className="text-green-600" />
                    </div>

                    <p className="mt-3 text-3xl font-black">₹8,460</p>

                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-green-700">
                      <TrendingUp size={14} />
                      Today&apos;s revenue
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <h3 className="font-black">Kitchen orders</h3>
                  <span className="text-xs font-semibold text-[#8a897e]">
                    Recent activity
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {orders.map((order, index) => (
                    <div
                      key={order.id}
                      style={{ animationDelay: `${index * 150}ms` }}
                      className="animate-fade-up flex items-center justify-between gap-3 rounded-2xl border border-[#f0ece5] p-3 transition duration-300 hover:-translate-y-1 hover:shadow-md sm:p-4"
                    >
                      <div>
                        <p className="text-sm font-black">{order.id}</p>
                        <p className="mt-1 text-xs text-[#89877e]">
                          {order.items}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-2 text-[10px] font-bold sm:text-xs ${order.style}`}
                      >
                        {order.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#25251f] p-4 text-white">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500">
                    <Zap size={20} />
                  </span>
                  <div>
                    <p className="text-xs text-white/60">Everything in sync</p>
                    <p className="text-sm font-bold">
                      Your restaurant, running smarter.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* FLOATING NOTIFICATION */}

            <div className="absolute -left-5 top-20 hidden animate-float items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-2xl sm:flex">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-green-100 text-green-700">
                <Check size={22} />
              </span>
              <div>
                <p className="text-xs text-[#89877e]">Order update</p>
                <p className="text-sm font-black">Order is ready!</p>
              </div>
            </div>

            <div className="absolute -right-3 bottom-16 hidden animate-float rounded-2xl border border-white bg-white p-4 shadow-2xl [animation-delay:1.5s] sm:block">
              <p className="text-xs font-semibold text-[#89877e]">
                Today&apos;s business
              </p>
              <p className="mt-2 flex items-center gap-2 text-xl font-black">
                ₹8,460
                <TrendingUp size={18} className="text-green-600" />
              </p>
            </div>
          </div>
        </div>
      </section>

      <OrderIdTracker />

      <PublicRestaurantSearch />

      {/* BENEFITS STRIP */}

      <section className="border-y border-[#eee5d7] bg-white/80">
        <div className="mx-auto grid  gap-8 px-5 py-10 sm:px-8 md:grid-cols-3">
          {benefits.map((benefit, index) => (
            <div
              key={benefit.title}
              className="animate-fade-up flex gap-4 md:border-r md:border-[#eee5d7] md:px-6 md:last:border-0"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-600">
                <Check size={20} />
              </span>

              <div>
                <h3 className="font-black">{benefit.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#74746a]">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}

      <section
        id="features"
        className="mx-auto  px-5 py-24 sm:px-8 lg:py-32"
      >
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">
            <Sparkles size={14} />
            Everything in one place
          </span>

          <h2 className="mt-6 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Less chaos.
            <br />
            <span className="text-[#f15a35]">More great experiences.</span>
          </h2>

          <p className="mt-5 leading-7 text-[#74746a]">
            Simple, powerful restaurant tools designed to make every shift
            easier for you and your team.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description, color }, index) => (
            <article
              key={title}
              className="animate-fade-up group rounded-[2rem] border border-[#eee5d7] bg-white p-7 transition duration-500 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_60px_-25px_rgba(70,45,20,.2)]"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              <span
                className={`grid h-14 w-14 place-items-center rounded-2xl transition duration-500 group-hover:rotate-[-8deg] group-hover:scale-110 ${color}`}
              >
                <Icon size={25} />
              </span>

              <h3 className="mt-7 text-xl font-black tracking-tight">
                {title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#74746a]">
                {description}
              </p>

              <div className="mt-6 flex items-center gap-2 text-sm font-bold text-orange-600 transition group-hover:gap-3">
                Discover more
                <ArrowRight size={16} />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section
        id="how-it-works"
        className="bg-[#f2eee5] px-5 py-24 sm:px-8 lg:py-28"
      >
        <div className="mx-auto ">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-black uppercase tracking-widest text-orange-600">
                A better way to serve
              </p>

              <h2 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                Three steps.
                <br />
                <span className="text-orange-600">A smoother shift.</span>
              </h2>

              <p className="mt-5 max-w-lg leading-7 text-[#74746a]">
                Give your customers a simple ordering experience and your team a
                system that keeps everything organized.
              </p>

              <div className="mt-10 space-y-7">
                {[
                  [
                    "01",
                    "Set up your restaurant",
                    "Add your dishes, categories, prices, and tables.",
                  ],
                  [
                    "02",
                    "Let customers scan and order",
                    "Customers scan your table QR and order from your digital menu.",
                  ],
                  [
                    "03",
                    "Prepare, serve, and track",
                    "Your kitchen receives orders and your dashboard tracks business activity.",
                  ],
                ].map(([number, title, description]) => (
                  <div key={number} className="group flex gap-5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-sm font-black text-orange-600 transition group-hover:bg-orange-500 group-hover:text-white">
                      {number}
                    </span>
                    <div>
                      <h3 className="text-lg font-black">{title}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#74746a]">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="animate-float rounded-[2rem] bg-white p-5 shadow-2xl sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#89877e]">
                      CUSTOMER EXPERIENCE
                    </p>
                    <h3 className="mt-2 text-2xl font-black">
                      Your digital menu
                    </h3>
                  </div>

                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-orange-600">
                    <Smartphone size={24} />
                  </span>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-[#fff3e8] p-5">
                    <div className="text-3xl">🍔</div>
                    <h4 className="mt-4 font-black">Classic Burger</h4>
                    <p className="mt-2 text-sm text-[#74746a]">
                      Fresh and delicious
                    </p>
                    <p className="mt-4 font-black text-orange-600">₹149</p>
                  </div>

                  <div className="rounded-2xl bg-[#eff5e9] p-5">
                    <div className="text-3xl">🍕</div>
                    <h4 className="mt-4 font-black">Cheese Pizza</h4>
                    <p className="mt-2 text-sm text-[#74746a]">
                      A cheesy favourite
                    </p>
                    <p className="mt-4 font-black text-orange-600">₹199</p>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-[#25251f] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white/60">
                      Order status
                    </span>
                    <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-bold text-green-400">
                      Preparing
                    </span>
                  </div>

                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-2/3 animate-progress rounded-full bg-orange-500" />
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
        <div className="mx-auto ">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-black uppercase tracking-widest text-orange-600">
              Simple and affordable
            </p>

            <h2 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">
              Powerful software.
              <br />
              <span className="text-orange-600">Small business pricing.</span>
            </h2>

            <p className="mt-5 text-[#74746a]">
              Choose the access period that works for your restaurant.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-6xl gap-5 md:grid-cols-3">
            {subscriptionPlans.map((plan) => (
              <article
                key={plan.plan}
                className={`relative flex flex-col rounded-[2rem] border bg-white p-7 shadow-lg transition hover:-translate-y-1 hover:shadow-xl ${plan.isPopular ? "border-[#f15a35] ring-2 ring-[#f15a35]/15" : "border-orange-100"}`}
              >
                {plan.isPopular && (
                  <span className="absolute -top-3 right-6 rounded-full bg-[#f15a35] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                    Popular
                  </span>
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#89877e]">
                      {`${plan.durationDays} day${Number(plan.durationDays) === 1 ? "" : "s"} access`}
                    </p>
                    <h3 className="mt-2 text-2xl font-black capitalize">{plan.plan} plan</h3>
                  </div>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-orange-600">
                    <ChefHat size={23} />
                  </span>
                </div>
                <p className="mt-7 flex items-baseline text-4xl font-black tracking-tight">
                  ₹{Number(plan.amount).toLocaleString("en-IN")}
                  <span className="ml-2 text-sm font-semibold text-[#74746a]">
                    / {plan.durationDays} days
                  </span>
                </p>
                <ul className="mt-7 flex-1 space-y-3 border-t border-[#eee5d7] pt-6 text-sm font-semibold">
                  {["Digital menu and product management", "QR code ordering", "Kitchen order management", "Sales and order dashboard"].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check size={16} className="mt-0.5 shrink-0 text-green-700" />{item}
                    </li>
                  ))}
                </ul>
                <Link
                  href={pricingHref}
                  className={`mt-7 block rounded-full px-5 py-3.5 text-center text-sm font-black transition ${plan.isPopular ? "bg-[#f15a35] text-white hover:bg-[#d94827]" : "border border-[#eee5d7] text-[#25251f] hover:border-orange-300 hover:bg-orange-50"}`}
                >
                  Get started <ArrowRight size={16} className="ml-1 inline" />
                </Link>
              </article>
            ))}
          </div>
          {!subscriptionPlans.length && (
            <p className="mx-auto mt-8 max-w-xl text-center text-sm text-[#74746a]">
              Subscription plans are being updated. Please check back soon.
            </p>
          )}
        </div>
      </section>

      {/* FINAL CTA */}

      <section className="px-5 pb-20 sm:px-8 lg:pb-24">
        <div className="relative mx-auto  overflow-hidden rounded-[2.5rem] bg-[#25251f] px-7 py-16 text-center sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 animate-blob rounded-full bg-orange-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 animate-blob rounded-full bg-green-500/10 blur-3xl" />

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
              Simplify ordering, keep your kitchen organized, and make every
              customer experience better with Tably.
            </p>

            <Link
              href={auth ? dashboardHref : "/signup"}
              className="group mt-9 inline-flex items-center rounded-full bg-orange-500 px-8 py-4 font-black text-white transition duration-300 hover:-translate-y-1 hover:bg-orange-600"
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

      <footer className="border-t border-[#eee5d7] bg-white/60">
        <div className="mx-auto flex  flex-wrap items-center justify-between gap-5 px-5 py-8 sm:px-8">
          <Link href="/" className="flex items-center gap-2 text-xl font-black">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500 text-white">
              <ChefHat size={19} />
            </span>
            Tably<span className="text-orange-500">.</span>
          </Link>

          <p className="text-sm text-[#74746a]">
            Simple tools for good food and busy teams.
          </p>

          <div className="flex flex-wrap gap-5 text-sm font-semibold text-[#74746a]">
            <Link href="/login" className="transition hover:text-orange-600">
              Login
            </Link>
            <Link href="/signup" className="transition hover:text-orange-600">
              Create account
            </Link>
            <Link
              href="/admin/login"
              className="transition hover:text-orange-600"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
