import { NextResponse } from "next/server";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { calculateSubscriptionPricing } from "@/lib/razorpay";
import PlatformSetting from "@/models/PlatformSetting";
import { normalizeSubscriptionPlans } from "@/lib/subscription-plans";
import { canUseDailySubscription } from "@/lib/subscription-eligibility";

export async function GET() {
  const { user, status } = await getRestaurantUser(["owner"], { allowExpiredSubscription: true });
  if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
  const settings = await PlatformSetting.findOne({ key: "billing" }).lean();
  const canUseDaily = await canUseDailySubscription(user.restaurantId);
  const plans = normalizeSubscriptionPlans(settings?.subscriptionPlans, settings?.subscriptionBaseAmount)
    .filter((plan) => plan.isActive && (plan.plan !== "daily" || canUseDaily));
  if (!plans.length) {
    return NextResponse.json({ success: true, data: { plans: [], taxPercent: Number(settings?.subscriptionTaxPercent ?? 0), gstPercent: Number(settings?.subscriptionGstPercent ?? 0) } });
  }
  const pricing = await calculateSubscriptionPricing(plans.find((plan) => plan.plan === "monthly")?.plan || plans[0].plan);
  pricing.plans = plans;
  return NextResponse.json({ success: true, data: pricing });
}
