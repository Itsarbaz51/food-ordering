import { NextResponse } from "next/server";
import Staff from "@/models/Staff";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { createStaffSchema } from "@/validations/staff.validation";

export async function GET() {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const staff = await Staff.find({ restaurantId: user.restaurantId }).sort({ isActive: -1, name: 1 }).lean();
    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    console.error("Get staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch staff" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = createStaffSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid staff details", errors: validation.error.flatten() }, { status: 400 });
    const staff = await Staff.create({ ...validation.data, restaurantId: user.restaurantId });
    return NextResponse.json({ success: true, data: staff }, { status: 201 });
  } catch (error) {
    console.error("Create staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to create staff member" }, { status: 500 });
  }
}
