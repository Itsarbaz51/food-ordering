import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";

export async function getSuperAdmin() {
  const auth = await getAuthUser();
  if (!auth?.userId) return { user: null, status: 401 };
  await connectDB();
  const user = await User.findById(auth.userId).select("_id name email role isActive");
  if (!user?.isActive || user.role !== "super_admin") return { user: null, status: 403 };
  return { user, status: 200 };
}
