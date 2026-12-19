import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import Subscription from "@/models/Subscription";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";

export async function GET() {
  try {
    const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const [restaurant, subscription, history] = await Promise.all([
      Restaurant.findById(user.restaurantId).select("name subscriptionStatus").lean(),
      Subscription.findOne({ restaurantId: user.restaurantId }).sort({ createdAt: -1 }).lean(),
      Payment.find({ restaurantId: user.restaurantId, provider: "razorpay", status: { $in: ["paid", "failed", "refunded"] } }).sort({ createdAt: -1 }).select("amount currency status transactionId providerOrderId paidAt createdAt").lean(),
    ]);
    return NextResponse.json({ success: true, data: { restaurant, subscription, history } });
  } catch (error) {
    console.error("Get subscription error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch subscription" }, { status: 500 });
  }
}
