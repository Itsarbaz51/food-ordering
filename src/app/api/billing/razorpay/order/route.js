import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import Payment from "@/models/Payment";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { getRazorpayCredentials, razorpayRequest } from "@/lib/razorpay";

export async function POST() {
  try {
    const { user, status } = await getRestaurantUser(["owner"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const restaurant = await Restaurant.findById(user.restaurantId).select("name subscriptionStatus").lean();
    if (!restaurant?.name) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
    const { keyId } = getRazorpayCredentials();
    const receipt = `s${user.restaurantId.toString().slice(-12)}${Date.now().toString(36)}`;
    const razorpayOrder = await razorpayRequest("orders", {
      method: "POST",
      body: {
        amount: 29900,
        currency: "INR",
        receipt,
        notes: { restaurantId: user.restaurantId.toString(), purchaseType: "monthly_subscription" },
      },
    });

    const payment = await Payment.create({
      restaurantId: user.restaurantId,
      amount: 299,
      currency: "INR",
      method: "online",
      status: "pending",
      provider: "razorpay",
      providerOrderId: razorpayOrder.id,
      notes: "Tably monthly subscription",
    });

    return NextResponse.json({
      success: true,
      data: {
        keyId,
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        paymentId: payment._id,
        restaurantName: restaurant.name,
        customerName: user.name,
        customerEmail: user.email,
      },
    });
  } catch (error) {
    console.error("Create subscription Razorpay order error:", error);
    const status = error.message === "Razorpay is not configured" ? 503 : error.status || 500;
    return NextResponse.json({ success: false, message: error.message || "Unable to start subscription payment" }, { status });
  }
}
