import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import User from "@/models/User";
import { getSuperAdmin } from "@/lib/admin-access";

const updateSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(["owner", "manager", "waiter", "kitchen", "cashier"]).optional(),
}).strict().refine((data) => Object.keys(data).length > 0);

export async function PATCH(request, { params }) {
  try {
    const { user: admin, status } = await getSuperAdmin();
    if (!admin) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid user ID" }, { status: 400 });
    const validation = updateSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid user update" }, { status: 400 });
    const account = await User.findOneAndUpdate({ _id: id, role: { $ne: "super_admin" } }, { $set: validation.data }, { returnDocument: "after", runValidators: true }).select("name email phone role restaurantId isActive");
    if (!account) return NextResponse.json({ success: false, message: "Restaurant user not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: account });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json({ success: false, message: "Unable to update user" }, { status: 500 });
  }
}
