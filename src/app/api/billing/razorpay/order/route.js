import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { calculateSubscriptionPricing, getRazorpayCredentials, razorpayRequest } from "@/lib/razorpay";
import { z } from "zod";
import PlatformSetting from "@/models/PlatformSetting";
import { isNewSubscriptionCustomer } from "@/lib/subscription-eligibility";

const bodySchema = z.object({
  plan: z.string().trim().min(2).max(40).optional(),
  months: z.coerce.number().int().min(1).max(3).optional(),
}).strict().refine((data) => !(data.plan && data.months));

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const restaurant = await Restaurant.findById(user.restaurantId).select("name subscriptionStatus").lean();
    if (!restaurant?.name) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
    const validation = bodySchema.safeParse(await request.json().catch(() => ({})));
    if (!validation.success) return NextResponse.json({ success: false, message: "Select a valid subscription plan" }, { status: 400 });
    const months = validation.data.months || 1;
    const plan = validation.data.plan || "monthly";
    const settings = await PlatformSetting.findOne({ key: "billing" }).lean();
    const configuredPlan = settings?.subscriptionPlans?.find((item) => item.plan === plan);
    if (configuredPlan?.onlyNewUsers && !(await isNewSubscriptionCustomer(user.restaurantId))) return NextResponse.json({ success: false, message: "This plan is available only for new subscription customers" }, { status: 403 });
    const pricing = await calculateSubscriptionPricing(validation.data.plan ? plan : months);
    const { keyId } = getRazorpayCredentials();
    const receipt = `s${user.restaurantId.toString().slice(-12)}${Date.now().toString(36)}`;
    const razorpayOrder = await razorpayRequest("orders", {
      method: "POST",
      body: {
        amount: Math.round(pricing.total * 100),
        currency: "INR",
        receipt,
        notes: {
          restaurantId: user.restaurantId.toString(),
          purchaseType: "subscription",
          ...(validation.data.plan ? { plan } : {}),
          months: String(months),
          durationDays: String(pricing.durationDays),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        keyId,
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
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
