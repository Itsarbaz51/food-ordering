import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import { getSuperAdmin } from "@/lib/admin-access";

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const restaurants = await Restaurant.find().populate("ownerId", "name email phone isActive").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: restaurants });
  } catch (error) {
    console.error("Admin restaurants error:", error);
    return NextResponse.json({ success: false, message: "Unable to load restaurants" }, { status: 500 });
  }
}
