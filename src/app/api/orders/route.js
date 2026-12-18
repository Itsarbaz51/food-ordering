import { NextResponse } from "next/server";
import Order from "@/models/Order";
import "@/models/Table";
import "@/models/Customer";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { hasPermission } from "@/lib/permissions";

const statuses = ["pending", "confirmed", "preparing", "ready", "served", "completed", "cancelled"];

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "kitchen", "cashier", "waiter"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    if (!hasPermission(user, "orders")) return NextResponse.json({ success: false, message: "You do not have orders permission" }, { status: 403 });
    const params = new URL(request.url).searchParams;
    const filter = { restaurantId: user.restaurantId };
    const orderStatus = params.get("status");
    const search = params.get("search")?.trim();
    if (orderStatus && orderStatus !== "all") {
      if (!statuses.includes(orderStatus)) return NextResponse.json({ success: false, message: "Invalid order status" }, { status: 400 });
      filter.orderStatus = orderStatus;
    }
    const safeSearch = search?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (safeSearch) filter.orderNumber = { $regex: safeSearch, $options: "i" };
    const orders = await Order.find(filter)
      .populate("tableId", "tableName tableNumber")
      .populate("customerId", "name phone")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error("Get orders error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch orders" }, { status: 500 });
  }
}
