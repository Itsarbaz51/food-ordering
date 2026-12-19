import { NextResponse } from "next/server";
import { z } from "zod";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { activatePaidSubscription, calculateSubscriptionPricing, markRazorpayPaymentPaid, razorpayRequest, verifyCheckoutSignature } from "@/lib/razorpay";
import { createHmac, timingSafeEqual } from "node:crypto";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(8).max(64).optional(),
  razorpay_payment_id: z.string().min(8).max(64),
  razorpay_signature: z.string().length(64),
  razorpay_subscription_id: z.string().optional(),
}).strict();

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = bodySchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid Razorpay payment details" }, { status: 400 });
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = validation.data;
    if (validation.data.razorpay_subscription_id) {
      const subscriptionId = validation.data.razorpay_subscription_id;
      const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${subscriptionId}|${paymentId}`).digest("hex");
      if (expected !== signature) return NextResponse.json({ success: false, message: "Subscription signature verification failed" }, { status: 400 });
      const subscription = await razorpayRequest(`subscriptions/${encodeURIComponent(subscriptionId)}`);
      const plan = subscription.notes?.plan || "monthly";
      const pricing = await calculateSubscriptionPricing(plan);
      const createdPayment = await Payment.create({ restaurantId: user.restaurantId, amount: pricing.total, subscriptionMonths: 1, subscriptionPlan: plan, subscriptionDurationDays: pricing.durationDays, currency: "INR", method: "online", status: "paid", transactionId: paymentId, provider: "razorpay", providerOrderId: subscriptionId, paidAt: new Date(), notes: `Recurring ${plan} subscription` });
      await activatePaidSubscription(createdPayment);
      return NextResponse.json({ success: true, message: "Recurring subscription activated" });
    }
    if (!validation.data.razorpay_subscription_id && (!orderId || !verifyCheckoutSignature(orderId, paymentId, signature))) {
      return NextResponse.json({ success: false, message: "Payment signature verification failed" }, { status: 400 });
    }

    const existingPayment = await Payment.findOne({
      restaurantId: user.restaurantId,
      provider: "razorpay",
      providerOrderId: orderId,
    });
    if (existingPayment?.status === "paid") {
      if (existingPayment.transactionId !== paymentId) {
        return NextResponse.json({ success: false, message: "This payment order has already been paid" }, { status: 409 });
      }
      await activatePaidSubscription(existingPayment);
      return NextResponse.json({ success: true, message: "Subscription is active" });
    }

    const razorpayPayment = await razorpayRequest(`payments/${encodeURIComponent(paymentId)}`);
    const razorpayOrder = await razorpayRequest(`orders/${encodeURIComponent(orderId)}`);
    const plan = razorpayOrder.notes?.plan || "monthly";
    const months = Number(razorpayOrder.notes?.months || 1);
    const pricing = await calculateSubscriptionPricing(razorpayOrder.notes?.plan ? plan : months);
    const durationDays = Number(razorpayOrder.notes?.durationDays || pricing.durationDays);
    if (
      razorpayPayment.order_id !== orderId ||
      razorpayOrder.notes?.restaurantId !== user.restaurantId.toString() ||
      !(razorpayOrder.notes?.plan ? typeof plan === "string" && plan.length >= 2 : Number.isInteger(months) && months >= 1 && months <= 3) ||
      !Number.isInteger(durationDays) || durationDays < 1 ||
      razorpayPayment.amount !== Math.round(pricing.total * 100) ||
      razorpayPayment.currency !== "INR" ||
      razorpayPayment.status !== "captured"
    ) {
      return NextResponse.json({ success: false, message: "Razorpay has not confirmed this payment" }, { status: 400 });
    }

    if (existingPayment) {
      const updated = await markRazorpayPaymentPaid(existingPayment, paymentId, {
        subscriptionMonths: months,
        subscriptionPlan: plan,
        subscriptionDurationDays: durationDays,
      });
      if (!updated) {
        const current = await Payment.findById(existingPayment._id);
        if (current?.status !== "paid" || current.transactionId !== paymentId) {
          return NextResponse.json({ success: false, message: "Unable to activate subscription" }, { status: 409 });
        }
        await activatePaidSubscription(current);
      }
    } else {
      const createdPayment = await Payment.create({
        restaurantId: user.restaurantId,
        amount: pricing.total,
        subscriptionMonths: months,
        subscriptionPlan: plan,
        subscriptionDurationDays: durationDays,
        currency: "INR",
        method: "online",
        status: "paid",
        transactionId: paymentId,
        provider: "razorpay",
        providerOrderId: orderId,
        paidAt: new Date(),
        notes: `Tably ${plan} subscription`,
      });
      await activatePaidSubscription(createdPayment);
    }
    return NextResponse.json({ success: true, message: "Subscription activated" });
  } catch (error) {
    console.error("Verify subscription payment error:", error);
    const status = error.message === "Razorpay is not configured" ? 503 : error.status || 500;
    return NextResponse.json({ success: false, message: error.message || "Unable to verify subscription payment" }, { status });
  }
}
