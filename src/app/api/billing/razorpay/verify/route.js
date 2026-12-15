import { NextResponse } from "next/server";
import { z } from "zod";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { activatePaidSubscription, markRazorpayPaymentPaid, razorpayRequest, verifyCheckoutSignature } from "@/lib/razorpay";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(8).max(64),
  razorpay_payment_id: z.string().min(8).max(64),
  razorpay_signature: z.string().length(64),
}).strict();

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = bodySchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid Razorpay payment details" }, { status: 400 });
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = validation.data;
    if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
      return NextResponse.json({ success: false, message: "Payment signature verification failed" }, { status: 400 });
    }

    const payment = await Payment.findOne({
      restaurantId: user.restaurantId,
      provider: "razorpay",
      providerOrderId: orderId,
    });
    if (!payment) return NextResponse.json({ success: false, message: "Subscription payment not found" }, { status: 404 });
    if (payment.status === "paid") {
      if (payment.transactionId !== paymentId) {
        return NextResponse.json({ success: false, message: "This payment order has already been paid" }, { status: 409 });
      }
      await activatePaidSubscription(payment);
      return NextResponse.json({ success: true, message: "Subscription is active" });
    }

    const razorpayPayment = await razorpayRequest(`payments/${encodeURIComponent(paymentId)}`);
    if (
      razorpayPayment.order_id !== orderId ||
      razorpayPayment.amount !== 29900 ||
      razorpayPayment.currency !== "INR" ||
      razorpayPayment.status !== "captured"
    ) {
      return NextResponse.json({ success: false, message: "Razorpay has not confirmed this payment" }, { status: 400 });
    }

    const updated = await markRazorpayPaymentPaid(payment, paymentId);
    if (!updated) {
      const current = await Payment.findById(payment._id);
      if (current?.status !== "paid" || current.transactionId !== paymentId) {
        return NextResponse.json({ success: false, message: "Unable to activate subscription" }, { status: 409 });
      }
      await activatePaidSubscription(current);
    }
    return NextResponse.json({ success: true, message: "Subscription activated" });
  } catch (error) {
    console.error("Verify subscription payment error:", error);
    const status = error.message === "Razorpay is not configured" ? 503 : error.status || 500;
    return NextResponse.json({ success: false, message: error.message || "Unable to verify subscription payment" }, { status });
  }
}
