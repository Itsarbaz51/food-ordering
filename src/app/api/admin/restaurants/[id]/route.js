import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Restaurant from "@/models/Restaurant";
import { getSuperAdmin } from "@/lib/admin-access";

const updateSchema = z.object({
  isActive: z.boolean().optional(),
}).strict().refine((data) => Object.keys(data).length > 0);

export async function PATCH(request, { params }) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid restaurant ID" }, { status: 400 });
    const validation = updateSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid restaurant update" }, { status: 400 });
    const restaurant = await Restaurant.findByIdAndUpdate(id, { $set: validation.data }, { returnDocument: "after", runValidators: true });
    if (!restaurant) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: restaurant });
  } catch (error) {
    console.error("Admin update restaurant error:", error);
    return NextResponse.json({ success: false, message: "Unable to update restaurant" }, { status: 500 });
  }
}
