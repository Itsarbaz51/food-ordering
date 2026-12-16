import { NextResponse } from "next/server";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { calculateSubscriptionPricing } from "@/lib/razorpay";

export async function GET() {
  const { user, status } = await getRestaurantUser(["owner"]);
  if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
  const pricing = await calculateSubscriptionPricing(1);
  return NextResponse.json({ success: true, data: pricing });
}
