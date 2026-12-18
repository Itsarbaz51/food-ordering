import KitchenDashboard from "@/components/dashboard/kitchen/KitchenDashboard";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { hasPermission } from "@/lib/permissions";

export default async function KitchenPage() {
  const auth = await getAuthUser();
  await connectDB();
  const user = auth?.userId ? await User.findById(auth.userId).select("role permissions isActive").lean() : null;
  if (!user?.isActive || !hasPermission(user, "kitchen")) redirect("/dashboard");
  return <KitchenDashboard />;
}
