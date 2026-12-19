import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import PlatformSetting from "@/models/PlatformSetting";
import { getSuperAdmin } from "@/lib/admin-access";
import { normalizeSubscriptionPlans } from "@/lib/subscription-plans";

const updateSchema = z.object({
  plan: z.enum(["trial", "daily", "monthly", "yearly"]).optional(),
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
    const currentSubscription = await Subscription.findById(id);
    if (!currentSubscription) return NextResponse.json({ success: false, message: "Subscription not found" }, { status: 404 });

    if (updateData.plan && updateData.plan !== currentSubscription.plan) {
      const now = new Date();
      const settings = await PlatformSetting.findOne({ key: "billing" }).lean();

      if (updateData.plan === "trial") {
        const trialEndsAt = new Date(now);
        trialEndsAt.setDate(trialEndsAt.getDate() + 14);
        updateData.amount ??= 0;
        updateData.durationDays = 14;
        updateData.status ??= "trial";
        updateData.startDate = now;
        updateData.endDate ??= trialEndsAt;
        updateData.trialEndsAt = trialEndsAt;
      } else {
        const configuredPlan = normalizeSubscriptionPlans(settings?.subscriptionPlans, settings?.subscriptionBaseAmount)
          .find((plan) => plan.plan === updateData.plan);
        updateData.amount ??= configuredPlan?.amount ?? 0;
        updateData.durationDays = configuredPlan?.durationDays || 1;
        updateData.status ??= "active";
        updateData.startDate = now;
        updateData.trialEndsAt = null;
        if (!updateData.endDate) {
          const endDate = new Date(now);
          endDate.setDate(endDate.getDate() + (configuredPlan?.durationDays || 1));
          updateData.endDate = endDate;
        }
      }
    }
    if (updateData.endDate && !updateData.status) updateData.status = updateData.endDate > new Date() ? "active" : "expired";
    const subscription = await Subscription.findByIdAndUpdate(id, { $set: updateData }, { returnDocument: "after", runValidators: true });
    if (!subscription) return NextResponse.json({ success: false, message: "Subscription not found" }, { status: 404 });
    await Restaurant.updateOne({ _id: subscription.restaurantId }, { $set: { subscriptionStatus: subscription.status } });
    return NextResponse.json({ success: true, data: subscription });
  } catch (error) {
    console.error("Admin update subscription error:", error);
    return NextResponse.json({ success: false, message: "Unable to update subscription" }, { status: 500 });
  }
}
