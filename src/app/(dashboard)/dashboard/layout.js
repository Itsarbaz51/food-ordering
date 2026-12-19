import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import SubscriptionAccessGuard from "@/components/dashboard/SubscriptionAccessGuard";
import DashboardPermissionGuard from "@/components/dashboard/DashboardPermissionGuard";

export const instant = false;

export default async function DashboardLayout({ children }) {
  await connection();
  const auth = await getAuthUser();

  if (!auth) {
    redirect("/login");
  }

  await connectDB();

  const user = await User.findById(auth.userId)
    .select("_id isActive role restaurantId permissions");

  if (!user || !user.isActive) {
    redirect("/login");
  }

  if (user.role === "super_admin") {
    redirect("/admin");
  }

  if (!user.restaurantId) {
    redirect("/login");
  }

  const restaurant = await Restaurant.findById(user.restaurantId).select("isActive subscriptionStatus").lean();
  if (!restaurant?.isActive) {
    redirect("/login");
  }

  const subscription = await Subscription.findOne({ restaurantId: user.restaurantId })
    .sort({ createdAt: -1 })
    .select("endDate status")
    .lean();
  const subscriptionEndDate = subscription?.endDate?.toISOString() || null;
  const subscriptionDaysLeft = subscription?.endDate
    ? Math.ceil((subscription.endDate.getTime() - new Date().getTime()) / 86400000)
    : null;
  const hasSubscriptionAccess = Boolean(
    subscription &&
    ["trial", "active"].includes(subscription.status) &&
    subscription.endDate &&
    subscription.endDate > new Date()
  );

  return (
    <div className={`min-h-screen bg-[#fffaf3] lg:grid ${hasSubscriptionAccess ? "lg:grid-cols-[250px_1fr]" : "lg:grid-cols-1"}`}>
      <SubscriptionAccessGuard endDate={subscriptionEndDate} daysLeft={subscriptionDaysLeft} role={user.role} hasSubscriptionAccess={hasSubscriptionAccess}>
        {hasSubscriptionAccess && <DashboardSidebar role={user.role} permissions={user.permissions || []} />}
        <div className="min-w-0"><DashboardPermissionGuard role={user.role} permissions={user.permissions || []}>{children}</DashboardPermissionGuard></div>
      </SubscriptionAccessGuard>
    </div>
  );
}
