import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Staff from "@/models/Staff";
import User from "@/models/User";
import { writeAudit } from "@/lib/audit";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { updateStaffSchema } from "@/validations/staff.validation";

export async function PATCH(request, { params }) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid staff ID" }, { status: 400 });
    const validation = updateStaffSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid staff details", errors: validation.error.flatten() }, { status: 400 });
    const staff = await Staff.findOneAndUpdate({ _id: id, restaurantId: user.restaurantId }, { $set: validation.data }, { returnDocument: "after", runValidators: true });
    if (!staff) return NextResponse.json({ success: false, message: "Staff member not found" }, { status: 404 });
    if (staff.userId) await User.findByIdAndUpdate(staff.userId, { $set: { name: staff.name, phone: staff.phone, role: staff.role, permissions: staff.permissions } });
    await writeAudit({ user, action: "staff.updated", resource: "staff", resourceId: staff._id, metadata: { role: staff.role, permissions: staff.permissions }, request });
    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    console.error("Update staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to update staff member" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid staff ID" }, { status: 400 });
    const staff = await Staff.findOneAndUpdate({ _id: id, restaurantId: user.restaurantId }, { $set: { isActive: false } }, { returnDocument: "after" });
    if (!staff) return NextResponse.json({ success: false, message: "Staff member not found" }, { status: 404 });
    await writeAudit({ user, action: "staff.deactivated", resource: "staff", resourceId: staff._id, request });
    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    console.error("Deactivate staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to deactivate staff member" }, { status: 500 });
  }
}
