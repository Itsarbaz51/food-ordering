import { NextResponse } from "next/server";
import Payment from "@/models/Payment";
import { connectDB } from "@/lib/db";
import { activatePaidSubscription, calculateSubscriptionPricing, markRazorpayPaymentPaid, razorpayRequest, verifyWebhookSignature } from "@/lib/razorpay";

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
    const order = await razorpayRequest(`orders/${encodeURIComponent(captured.order_id)}`);
    const plan = order.notes?.plan || "monthly";
    const months = Number(order.notes?.months || 1);
    const pricing = await calculateSubscriptionPricing(order.notes?.plan ? plan : months);
    const durationDays = Number(order.notes?.durationDays || pricing.durationDays);
    if (captured.amount !== Math.round(pricing.total * 100) || captured.currency !== "INR" || !order.notes?.restaurantId || !(order.notes?.plan ? ["daily", "monthly", "yearly"].includes(plan) : Number.isInteger(months) && months >= 1 && months <= 3) || !Number.isInteger(durationDays) || durationDays < 1) {
      return NextResponse.json({ success: false, message: "Payment amount mismatch" }, { status: 400 });
    }
    if (!payment) {
      const createdPayment = await Payment.create({
        restaurantId: order.notes.restaurantId,
        amount: pricing.total,
        subscriptionMonths: months,
        subscriptionPlan: plan,
        subscriptionDurationDays: durationDays,
        currency: "INR",
        method: "online",
        status: "paid",
        transactionId: captured.id,
        provider: "razorpay",
        providerOrderId: captured.order_id,
        paidAt: new Date(),
        notes: `Tably ${plan} subscription`,
      });
      await activatePaidSubscription(createdPayment);
      return NextResponse.json({ received: true });
    }
    if (payment.status === "paid" && payment.transactionId === captured.id) {
      await activatePaidSubscription(payment);
      return NextResponse.json({ received: true });
    }

    const updated = await markRazorpayPaymentPaid(payment, captured.id, {
      subscriptionMonths: months,
      subscriptionPlan: plan,
      subscriptionDurationDays: durationDays,
    });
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
