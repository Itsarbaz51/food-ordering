import { NextResponse } from "next/server";
import Customer from "@/models/Customer";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { hasPermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "cashier", "waiter"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    if (!hasPermission(user, "customers")) return NextResponse.json({ success: false, message: "You do not have customers permission" }, { status: 403 });

    const params = new URL(request.url).searchParams;
    const search = params.get("search")?.trim();
    const filter = { restaurantId: user.restaurantId, isActive: true };
    const safeSearch = search?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (safeSearch) filter.$or = [
      { name: { $regex: safeSearch, $options: "i" } },
      { phone: { $regex: safeSearch, $options: "i" } },
    ];

    const customers = await Customer.find(filter).sort({ updatedAt: -1 }).limit(200).lean();
    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error("Get customers error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch customers" }, { status: 500 });
  }
}
