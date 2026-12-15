import { NextResponse } from "next/server";
import Customer from "@/models/Customer";
import { getRestaurantUser } from "@/lib/restaurant-access";

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "cashier"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });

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
