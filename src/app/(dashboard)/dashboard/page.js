import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, ClipboardList, ExternalLink, Package, Store } from "lucide-react";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";
import Order from "@/models/Order";
import Product from "@/models/Product";
import LogoutButton from "@/components/auth/LogoutButton";
import CopyMenuLinkButton from "@/components/dashboard/CopyMenuLinkButton";
import MenuQrShareCard from "@/components/dashboard/MenuQrShareCard";

export const instant = false;

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const firstProductImage = (product) => typeof product.images?.[0] === "string" ? product.images[0] : product.images?.[0]?.url || product.image;

export default async function RestaurantDashboardPage() {
  await connection();
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/login");

  await connectDB();
  const user = await User.findById(auth.userId).select("name email role restaurantId isActive").lean();
  if (!user?.isActive) redirect("/login");
  if (user.role === "super_admin") redirect("/admin");
  if (!user.restaurantId) redirect("/login");

  const restaurant = await Restaurant.findById(user.restaurantId).select("name slug subscriptionStatus").lean();
  if (!restaurant) redirect("/login");
  const menuUrl = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/r/${restaurant.slug}` : `/r/${restaurant.slug}`;

  const [productCount, orderCount, activeOrderCount, products] = await Promise.all([
    Product.countDocuments({ restaurantId: restaurant._id, isActive: true }),
    Order.countDocuments({ restaurantId: restaurant._id }),
    Order.countDocuments({ restaurantId: restaurant._id, orderStatus: { $in: ["pending", "confirmed", "preparing", "ready"] } }),
    Product.find({ restaurantId: restaurant._id, isActive: true }).sort({ createdAt: -1 }).limit(6).select("name image images price discountPrice foodType").lean(),
  ]);

  const stats = [
    { label: "Menu items", value: productCount, icon: Package, color: "bg-[#fff0e7] text-[#e9582a]" },
    { label: "Total orders", value: orderCount, icon: ClipboardList, color: "bg-[#edf3e6] text-[#54813e]" },
    { label: "Orders in progress", value: activeOrderCount, icon: Store, color: "bg-[#fff2d9] text-[#a86c17]" },
  ];

  return <main className="min-h-screen bg-[#fffaf3] px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-center justify-between gap-4"><Link href="/" className="flex items-center gap-2 text-xl font-black text-[#202219]"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e9582a] text-white">T</span>Tably <span className="ml-1 text-sm font-semibold text-[#89877e]">/ Restaurant</span></Link><LogoutButton /></header>
    <section className="mt-10 rounded-4xl bg-[#202219] p-7 text-white sm:p-10"><div className="flex flex-wrap items-end justify-between gap-6"><div><p className="text-sm font-semibold text-[#ffad8f]">Restaurant workspace</p><h1 className="mt-2 text-4xl font-black sm:text-5xl">Welcome, {user.name.split(" ")[0]}</h1><p className="mt-3 text-white/60">Here’s what’s happening at {restaurant.name}.</p></div><Link href={`/r/${restaurant.slug}`} target="_blank" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#202219] transition hover:bg-[#fff0e7]">Open customer menu <ExternalLink size={16} /></Link></div></section>
    <section className="mt-6 grid gap-4 sm:grid-cols-3">{stats.map(({ label, value, icon: Icon, color }) => <article key={label} className="rounded-2xl border border-[#eee5d7] bg-white p-5"><span className={`grid h-11 w-11 place-items-center rounded-xl ${color}`}><Icon size={20} /></span><p className="mt-5 text-sm font-semibold text-[#73746a]">{label}</p><p className="mt-1 text-3xl font-black text-[#202219]">{value}</p></article>)}</section>
    <section className="mt-8 rounded-2xl border border-[#eee5d7] bg-white p-6 sm:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Menu preview</p><h2 className="mt-2 text-2xl font-black">Your products</h2></div><Link href="/dashboard/menu" className="text-sm font-bold text-[#e9582a] hover:underline">Manage menu <ArrowUpRight className="ml-1 inline" size={15} /></Link></div>{products.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => { const image = firstProductImage(product); return <Link key={product._id.toString()} href={`/dashboard/menu/${product._id}`} className="flex items-center gap-3 rounded-xl border border-[#f0eee9] p-3 transition hover:border-[#f0c4b4] hover:bg-[#fffaf3]"><div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#f6f2ea]">{image ? <img src={image} alt={product.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-[#aaa69b]">No image</div>}</div><div className="min-w-0"><p className="truncate font-bold text-[#202219]">{product.name}</p><p className="mt-1 text-sm text-[#73746a]">{money(product.discountPrice ?? product.price)} · {product.foodType?.replace("_", " ")}</p><p className="mt-1 text-xs font-bold text-[#e9582a]">View details</p></div></Link>; })}</div> : <p className="mt-5 rounded-xl bg-[#f6f2ea] p-4 text-sm text-[#73746a]">No active products yet. Add products from the menu page.</p>}</section>
    <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_.8fr]"><article className="rounded-2xl border border-[#eee5d7] bg-white p-6 sm:p-8"><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Your next step</p><h2 className="mt-3 text-2xl font-black">Keep orders moving</h2><p className="mt-2 max-w-lg leading-6 text-[#73746a]">Open the kitchen screen to accept incoming orders and update customers when their food is ready.</p><Link href="/dashboard/kitchen" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-5 py-3 font-bold text-white transition hover:bg-[#cf4821]">Open kitchen screen <ArrowUpRight size={17} /></Link></article><article className="rounded-2xl border border-[#eee5d7] bg-white p-6 sm:p-8"><p className="text-sm font-bold uppercase tracking-[.15em] text-[#73746a]">Customer menu link</p><h2 className="mt-3 text-xl font-black">Share your menu</h2><p className="mt-1 text-sm font-semibold text-[#202219]">{restaurant.name}</p><div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-[#f6f2ea] p-3"><p className="min-w-0 flex-1 break-all text-sm font-semibold text-[#56584e]">{menuUrl}</p><CopyMenuLinkButton value={menuUrl} /></div><MenuQrShareCard restaurantName={restaurant.name} menuUrl={menuUrl} /><p className="mt-3 text-sm text-[#73746a]">Subscription: <span className="font-bold capitalize text-[#202219]">{restaurant.subscriptionStatus}</span></p></article></section>
  </div></main>;
}
