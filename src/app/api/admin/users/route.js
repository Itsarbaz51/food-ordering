import { NextResponse } from "next/server";
import User from "@/models/User";
import { getSuperAdmin } from "@/lib/admin-access";

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const users = await User.find({ role: { $ne: "super_admin" } }).select("name email phone role restaurantId isActive createdAt").populate("restaurantId", "name slug").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: users });
  } catch (error) {
    console.error("Admin users error:", error);
    return NextResponse.json({ success: false, message: "Unable to load users" }, { status: 500 });
  }
}
