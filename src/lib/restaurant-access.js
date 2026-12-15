import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";

export async function getRestaurantUser(roles = ["owner"]) {
  const auth = await getAuthUser();
  if (!auth?.userId) return { user: null, status: 401 };

  await connectDB();
  const user = await User.findById(auth.userId).select("_id role restaurantId isActive");
  if (!user || !user.isActive || !user.restaurantId || !roles.includes(user.role)) {
    return { user: null, status: 403 };
  }

  return { user, status: 200 };
}
