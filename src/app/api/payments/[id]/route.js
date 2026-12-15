import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Payment from "@/models/Payment";
import Order from "@/models/Order";
import { getRestaurantUser } from "@/lib/restaurant-access";

const actionSchema = z.object({
  action: z.enum(["collect-cod", "confirm-upi"]),
  manualReference: z.string().trim().min(4).max(40).regex(/^[a-zA-Z0-9-]+$/).optional(),
}).strict().refine((data) => data.action !== "confirm-upi" || Boolean(data.manualReference), {
  message: "Enter the UPI reference number",
  path: ["manualReference"],
});

export async function PATCH(request, { params }) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "cashier"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid payment ID" }, { status: 400 });
    const validation = actionSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid payment action" }, { status: 400 });
    const payment = await Payment.findOne({ _id: id, restaurantId: user.restaurantId });
    if (!payment) return NextResponse.json({ success: false, message: "Payment not found" }, { status: 404 });
    if (payment.status !== "pending") {
      return NextResponse.json({ success: false, message: "This payment is no longer pending" }, { status: 400 });
    }
    if (validation.data.action === "collect-cod" && payment.method !== "cod") {
      return NextResponse.json({ success: false, message: "This payment is not cash on delivery" }, { status: 400 });
    }
    if (validation.data.action === "confirm-upi" && payment.method !== "online") {
      return NextResponse.json({ success: false, message: "This payment is not a UPI transfer" }, { status: 400 });
    }
    payment.status = "paid";
    payment.paidAt = new Date();
    payment.collectedBy = user._id;
    payment.manualReference = validation.data.manualReference || "";
    await payment.save();
    if (payment.orderId) {
      await Order.updateOne({ _id: payment.orderId, restaurantId: user.restaurantId }, { $set: { paymentStatus: "paid", paidAt: payment.paidAt, paymentReference: payment.manualReference || null } });
    }
    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    console.error("Update payment error:", error);
    return NextResponse.json({ success: false, message: "Unable to update payment" }, { status: 500 });
  }
}
