import { redirect } from "next/navigation";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import SubscriptionReminderLog from "@/models/SubscriptionReminderLog";
import AdminNavigation from "@/components/admin/AdminNavigation";

export const instant = false;

export default async function ReminderLogsPage() {
  await connection();
  const auth = await getAuthUser();
  if (!auth?.userId) redirect("/admin/login");
  await connectDB();
  const admin = await User.findById(auth.userId).select("role isActive").lean();
  if (!admin?.isActive || admin.role !== "super_admin") redirect("/dashboard");
  const logs = await SubscriptionReminderLog.find().sort({ createdAt: -1 }).limit(200).populate("restaurantId", "name").lean();
  return <main className="min-h-screen bg-[#fffaf3] px-5 py-7 text-[#202219] sm:px-8"><div className="mx-auto max-w-7xl"><AdminNavigation /><div className="mt-10"><p className="text-sm font-bold uppercase tracking-[.16em] text-[#e9582a]">Subscription emails</p><h1 className="mt-2 text-4xl font-black">Reminder logs</h1><p className="mt-2 text-[#73746a]">Subscription expiry emails sent to restaurant owners.</p></div><div className="mt-7 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Restaurant", "Owner email", "Reminder", "Status", "Sent at", "Error"].map((heading) => <th key={heading} className="px-5 py-4 font-bold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{logs.length ? logs.map((log) => <tr key={log._id.toString()}><td className="px-5 py-4 font-bold">{log.restaurantId?.name || "—"}</td><td className="px-5 py-4">{log.ownerEmail}</td><td className="px-5 py-4">{log.daysLeft === 0 ? "Today" : `${log.daysLeft} days left`}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${log.status === "sent" ? "bg-[#edf3e6] text-[#54813e]" : "bg-red-50 text-red-700"}`}>{log.status}</span></td><td className="px-5 py-4">{new Date(log.sentAt).toLocaleString("en-IN")}</td><td className="px-5 py-4 text-red-700">{log.error || "—"}</td></tr>) : <tr><td colSpan={6} className="px-5 py-16 text-center text-[#89877e]">No reminder logs yet.</td></tr>}</tbody></table></div></div></main>;
}
