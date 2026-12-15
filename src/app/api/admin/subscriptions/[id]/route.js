import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import { getSuperAdmin } from "@/lib/admin-access";

const updateSchema = z.object({
  plan: z.enum(["trial", "monthly", "yearly"]).optional(),
  status: z.enum(["trial", "active", "expired", "cancelled"]).optional(),
  amount: z.coerce.number().min(0).optional(),
  endDate: z.coerce.date().optional(),
}).strict().refine((data) => Object.keys(data).length > 0);

export async function PATCH(request, { params }) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid subscription ID" }, { status: 400 });
    const validation = updateSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid subscription update" }, { status: 400 });
    const updateData = { ...validation.data };
    if (updateData.endDate && !updateData.status) updateData.status = updateData.endDate > new Date() ? "active" : "expired";
    const subscription = await Subscription.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
    if (!subscription) return NextResponse.json({ success: false, message: "Subscription not found" }, { status: 404 });
    await Restaurant.updateOne({ _id: subscription.restaurantId }, { $set: { subscriptionStatus: subscription.status } });
    return NextResponse.json({ success: true, data: subscription });
  } catch (error) {
    console.error("Admin update subscription error:", error);
    return NextResponse.json({ success: false, message: "Unable to update subscription" }, { status: 500 });
  }
}
