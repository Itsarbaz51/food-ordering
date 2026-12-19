import { NextResponse } from "next/server";
import { z } from "zod";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";

const bodySchema = z.object({
  orderId: z.string().min(8).max(64),
  reason: z.string().trim().max(200).optional(),
}).strict();

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = bodySchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid payment order" }, { status: 400 });
    const payment = await Payment.findOneAndUpdate(
      { restaurantId: user.restaurantId, provider: "razorpay", providerOrderId: validation.data.orderId, status: "pending" },
      { $set: { status: "failed", failureReason: validation.data.reason || "Checkout cancelled by customer" } },
      { returnDocument: "after" }
    ).select("_id status failureReason");
    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    console.error("Cancel subscription payment error:", error);
    return NextResponse.json({ success: false, message: "Unable to close cancelled payment" }, { status: 500 });
  }
}
