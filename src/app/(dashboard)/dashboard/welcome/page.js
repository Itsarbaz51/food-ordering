import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export default async function StaffWelcomePage() {
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/login");
  await connectDB();
  const user = await User.findById(auth.userId).select("name role isActive restaurantId").lean();
  if (!user?.isActive || !user.restaurantId) redirect("/login");
  if (["owner", "manager"].includes(user.role)) redirect("/dashboard");
  return <main className="grid min-h-[calc(100vh-80px)] place-items-center px-6 py-12"><section className="w-full max-w-2xl rounded-3xl border border-[#eee5d7] bg-white p-8 text-center shadow-sm sm:p-12"><div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-[#fff0e7] text-4xl">👋</div><p className="mt-6 text-sm font-bold uppercase tracking-[.18em] text-[#e9582a]">Welcome to Tably</p><h1 className="mt-3 text-4xl font-black text-[#202219]">Welcome, {user.name}</h1><p className="mx-auto mt-4 max-w-lg leading-7 text-[#73746a]">Your staff workspace is ready. Use the sidebar to open the pages and tools assigned to your role.</p></section></main>;
}
