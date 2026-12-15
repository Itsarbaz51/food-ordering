import { NextResponse } from "next/server";
import Order from "@/models/Order";
import { getSuperAdmin } from "@/lib/admin-access";

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const orders = await Order.find().populate("restaurantId", "name slug").sort({ createdAt: -1 }).limit(500).lean();
    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error("Admin orders error:", error);
    return NextResponse.json({ success: false, message: "Unable to load platform orders" }, { status: 500 });
  }
}
