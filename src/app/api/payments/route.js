import { NextResponse } from "next/server";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "cashier"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const params = new URL(request.url).searchParams;
    // Subscription payments have no orderId and belong only in subscription history.
    const filter = { restaurantId: user.restaurantId, orderId: { $ne: null } };
    if (["pending", "paid", "failed", "cancelled", "refunded"].includes(params.get("status"))) filter.status = params.get("status");
    const payments = await Payment.find(filter).populate({ path: "orderId", select: "restaurantId orderNumber customerName customerPhone items subtotal taxAmount discountAmount totalAmount createdAt", populate: { path: "restaurantId", select: "name" } }).sort({ createdAt: -1 }).limit(200).lean();
    return NextResponse.json({ success: true, data: payments });
  } catch (error) {
    console.error("Get payments error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch payments" }, { status: 500 });
  }
}
