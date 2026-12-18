import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import AuditLog from "@/models/AuditLog";

export default async function ActivityLogsPage() {
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/login");
  await connectDB();
  const owner = await User.findById(auth.userId).select("role restaurantId isActive").lean();
  if (!owner?.isActive || owner.role !== "owner" || !owner.restaurantId) redirect("/dashboard");
  const logs = await AuditLog.find({ restaurantId: owner.restaurantId }).sort({ createdAt: -1 }).limit(200).lean();
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl"><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Staff activity</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Activity logs</h1><p className="mt-2 text-[#73746a]">Review staff and account actions in your restaurant.</p><div className="mt-7 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Actor", "Action", "Resource", "Details", "Time"].map((heading) => <th key={heading} className="px-5 py-4 font-bold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{logs.length ? logs.map((log) => <tr key={log._id.toString()}><td className="px-5 py-4 font-bold">{log.actorName || "System"}</td><td className="px-5 py-4">{log.action}</td><td className="px-5 py-4">{log.resource || "—"}</td><td className="max-w-sm px-5 py-4 text-xs text-[#73746a]">{JSON.stringify(log.metadata || {})}</td><td className="px-5 py-4">{new Date(log.createdAt).toLocaleString("en-IN")}</td></tr>) : <tr><td colSpan={5} className="px-5 py-16 text-center text-[#89877e]">No activity logs yet.</td></tr>}</tbody></table></div></div></main>;
}
