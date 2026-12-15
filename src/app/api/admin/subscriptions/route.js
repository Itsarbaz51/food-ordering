import { NextResponse } from "next/server";
import Subscription from "@/models/Subscription";
import { getSuperAdmin } from "@/lib/admin-access";

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const subscriptions = await Subscription.find().populate("restaurantId", "name slug isActive subscriptionStatus").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: subscriptions });
  } catch (error) {
    console.error("Admin subscriptions error:", error);
    return NextResponse.json({ success: false, message: "Unable to load subscriptions" }, { status: 500 });
  }
}
