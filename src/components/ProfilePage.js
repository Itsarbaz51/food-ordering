import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export default async function ProfilePage({ portal = "restaurant", expectedRole = "owner", loginPath = "/login", unauthorizedPath = "/dashboard" }) {
  await connection();
  const auth = await getAuthUser();
  if (!auth?.userId) redirect(loginPath);
  await connectDB();
  const user = await User.findById(auth.userId).select("name email role isActive").lean();
  if (!user?.isActive || user.role !== expectedRole) redirect(unauthorizedPath);

  return <main className="min-h-screen bg-[#fffaf3] px-5 py-8 text-[#202219] sm:px-8"><div className="mx-auto max-w-3xl"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#e9582a]">{portal === "admin" ? "Platform account" : "Restaurant account"}</p><h1 className="mt-2 text-4xl font-black">My profile</h1><p className="mt-2 text-[#73746a]">View your account information.</p><section className="mt-8 rounded-3xl border border-[#eee5d7] bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-4 border-b border-[#eee5d7] pb-6"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#fff0e7] text-2xl font-black text-[#e9582a]">{user.name?.charAt(0)?.toUpperCase() || "U"}</div><div><h2 className="text-2xl font-black">{user.name}</h2><p className="mt-1 text-sm text-[#73746a]">{user.email}</p></div></div><dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Full name</dt><dd className="mt-1 font-semibold">{user.name}</dd></div><div><dt className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Email</dt><dd className="mt-1 font-semibold">{user.email}</dd></div><div><dt className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Role</dt><dd className="mt-1 font-semibold capitalize">{user.role.replaceAll("_", " ")}</dd></div><div><dt className="text-xs font-bold uppercase tracking-wider text-[#89877e]">Status</dt><dd className="mt-1 font-semibold text-[#54813e]">{user.isActive ? "Active" : "Inactive"}</dd></div></dl></section></div></main>;
}
