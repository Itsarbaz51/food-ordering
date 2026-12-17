import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";

export async function getRestaurantUser(roles = ["owner"]) {
  const auth = await getAuthUser();
  if (!auth?.userId) return { user: null, status: 401 };

  await connectDB();
  const user = await User.findById(auth.userId).select("_id name role restaurantId isActive permissions");
  if (!user || !user.isActive || !user.restaurantId || !roles.includes(user.role)) {
    return { user: null, status: 403 };
  }

  const restaurant = await Restaurant.findById(user.restaurantId).select("isActive").lean();
  if (!restaurant?.isActive) return { user: null, status: 403 };

  return { user, status: 200 };
}
