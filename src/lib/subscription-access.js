import Restaurant from "@/models/Restaurant";
import Subscription from "@/models/Subscription";

export async function hasActiveRestaurantSubscription(restaurantId) {
  if (!restaurantId) return false;

  const [restaurant, subscription] = await Promise.all([
    Restaurant.findById(restaurantId).select("isActive").lean(),
    Subscription.findOne({ restaurantId }).sort({ createdAt: -1 }).select("status endDate").lean(),
  ]);

  return Boolean(
    restaurant?.isActive &&
    ["trial", "active"].includes(subscription?.status) &&
    subscription?.endDate &&
    new Date(subscription.endDate).getTime() > Date.now()
  );
}
