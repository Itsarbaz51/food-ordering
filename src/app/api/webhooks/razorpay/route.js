import { NextResponse } from "next/server";
import Payment from "@/models/Payment";
import { connectDB } from "@/lib/db";
import { activatePaidSubscription, markRazorpayPaymentPaid, verifyWebhookSignature } from "@/lib/razorpay";

export async function POST(request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ success: false, message: "Invalid webhook signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    if (event.event !== "payment.captured") return NextResponse.json({ received: true });
    const captured = event.payload?.payment?.entity;
    if (!captured?.id || !captured?.order_id) return NextResponse.json({ success: false, message: "Invalid payment event" }, { status: 400 });

    await connectDB();
    const payment = await Payment.findOne({ provider: "razorpay", providerOrderId: captured.order_id });
    if (!payment) return NextResponse.json({ received: true });
    if (captured.amount !== 29900 || captured.currency !== "INR") {
      return NextResponse.json({ success: false, message: "Payment amount mismatch" }, { status: 400 });
    }
    if (payment.status === "paid" && payment.transactionId === captured.id) {
      await activatePaidSubscription(payment);
      return NextResponse.json({ received: true });
    }

    const updated = await markRazorpayPaymentPaid(payment, captured.id);
    if (!updated) {
      const current = await Payment.findById(payment._id);
      if (current?.status === "paid" && current.transactionId === captured.id) {
        await activatePaidSubscription(current);
      }
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json({ success: false, message: "Unable to process payment webhook" }, { status: 500 });
  }
}
