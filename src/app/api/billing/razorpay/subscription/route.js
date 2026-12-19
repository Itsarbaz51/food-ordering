import { NextResponse } from "next/server";
import { z } from "zod";
import Restaurant from "@/models/Restaurant";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { getRazorpayCredentials, razorpayRequest } from "@/lib/razorpay";
const schema = z.object({ plan: z.string().trim().min(2).max(40) }).strict();
export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = schema.safeParse(await request.json());
    if (!validation.success || !process.env.PLAN_ID) return NextResponse.json({ success: false, message: "Recurring subscription is not configured" }, { status: 400 });
    const restaurant = await Restaurant.findById(user.restaurantId).select("name").lean();
    const { keyId } = getRazorpayCredentials();
    const subscription = await razorpayRequest("subscriptions", { method: "POST", body: { plan_id: process.env.PLAN_ID, total_count: 3, customer_notify: 1, notes: { restaurantId: user.restaurantId.toString(), plan: validation.data.plan, purchaseType: "subscription" } } });
    return NextResponse.json({ success: true, data: { keyId, subscriptionId: subscription.id, restaurantName: restaurant?.name, customerName: user.name, customerEmail: user.email } });
  } catch (error) { return NextResponse.json({ success: false, message: error.message || "Unable to start recurring subscription" }, { status: error.status || 500 }); }
}
