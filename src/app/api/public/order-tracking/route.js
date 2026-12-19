import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import Order from "@/models/Order";
import { connectDB } from "@/lib/db";
import { hasActiveRestaurantSubscription } from "@/lib/subscription-access";

export async function GET(request) {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderId")?.trim();
  if (!orderNumber) return NextResponse.json({ success: false, message: "Order ID is required" }, { status: 400 });
  const order = await Order.findOne({ orderNumber }).select("restaurantId trackingToken").lean();
  const restaurant = order && await Restaurant.findOne({ _id: order.restaurantId, isActive: true }).select("_id slug").lean();
  if (!restaurant || !(await hasActiveRestaurantSubscription(restaurant._id))) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
  return NextResponse.json({ success: true, trackingToken: order.trackingToken, restaurantSlug: restaurant.slug });
}
