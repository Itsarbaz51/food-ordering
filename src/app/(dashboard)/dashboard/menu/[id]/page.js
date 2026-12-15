import Link from "next/link";
import { ArrowLeft, Clock3, Pencil, Utensils } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default async function ProductDetailPage({ params }) {
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/login");

  await connectDB();
  const user = await User.findById(auth.userId).select("restaurantId isActive role").lean();
  if (!user?.isActive || !user.restaurantId || user.role === "super_admin") redirect("/dashboard");

  const { id } = await params;
  const product = await Product.findOne({ _id: id, restaurantId: user.restaurantId })
    .populate("categoryId", "name")
    .lean();
  if (!product) notFound();

  const images = product.images?.length ? product.images.map((image) => typeof image === "string" ? image : image?.url).filter(Boolean) : product.image ? [product.image] : [];

  return <main className="min-h-screen bg-[#fffaf3] px-5 py-7 sm:px-8">
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-[#73746a] hover:text-[#202219]"><ArrowLeft size={16} /> Back to dashboard</Link>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Product detail</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">{product.name}</h1></div><Link href="/dashboard/menu" className="inline-flex items-center gap-2 rounded-xl bg-[#e9582a] px-4 py-3 text-sm font-bold text-white hover:bg-[#cf4821]"><Pencil size={16} /> Manage menu</Link></div>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-2xl border border-[#eee5d7] bg-white p-5 sm:p-7">
          {images.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{images.map((image, index) => <div key={`${image}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-[#f6f2ea]"><img src={image} alt={`${product.name} ${index + 1}`} className="h-full w-full object-contain" /></div>)}</div> : <div className="grid min-h-64 place-items-center rounded-xl bg-[#f6f2ea] text-sm text-[#89877e]">No product images</div>}
        </div>
        <div className="rounded-2xl border border-[#eee5d7] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${product.isActive && product.isAvailable ? "bg-[#edf3e6] text-[#54813e]" : "bg-red-50 text-red-700"}`}>{product.isActive && product.isAvailable ? "Available" : "Unavailable"}</span><span className="text-sm capitalize text-[#73746a]">{product.foodType?.replace("_", " ")}</span></div>
          <p className="mt-6 text-3xl font-black text-[#202219]">{money(product.discountPrice ?? product.price)} {product.discountPrice != null && <span className="ml-2 text-base font-medium text-[#aaa69b] line-through">{money(product.price)}</span>}</p>
          <p className="mt-2 text-sm font-semibold text-[#73746a]">Category: {product.categoryId?.name || "Uncategorized"}</p>
          <p className="mt-6 leading-7 text-[#56584e]">{product.description || "No description added for this product."}</p>
          <div className="mt-7 grid gap-3 border-t border-[#f0eee9] pt-5 sm:grid-cols-2"><div className="flex items-center gap-2 text-sm font-semibold text-[#56584e]"><Clock3 size={17} className="text-[#e9582a]" /> {product.preparationTime || 15} minutes</div><div className="flex items-center gap-2 text-sm font-semibold text-[#56584e]"><Utensils size={17} className="text-[#e9582a]" /> {images.length} images</div></div>
        </div>
      </section>
    </div>
  </main>;
}
