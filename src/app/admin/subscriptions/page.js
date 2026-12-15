import AdminNavigation from "@/components/admin/AdminNavigation";
import AdminConsolePage from "@/components/admin/AdminConsolePage";

export default function AdminSubscriptionsPage() {
  return <main className="min-h-screen bg-[#fffaf3] px-5 py-7 text-[#202219] sm:px-8"><div className="mx-auto max-w-7xl"><AdminNavigation /><AdminConsolePage kind="subscriptions" /></div></main>;
}
