import { NextResponse } from "next/server";
import { z } from "zod";
import PlatformSetting from "@/models/PlatformSetting";
import { getSuperAdmin } from "@/lib/admin-access";
import { connectDB } from "@/lib/db";
import { normalizeSubscriptionPlans } from "@/lib/subscription-plans";

const schema = z.object({
  subscriptionPlans: z.array(z.object({
    plan: z.string().trim().min(2).max(40),
    amount: z.coerce.number().min(0).max(1000000),
    durationDays: z.coerce.number().int().min(1),
    isActive: z.boolean(),
    isPopular: z.boolean(),
    onlyNewUsers: z.boolean(),
  }).strict()).min(1).max(20)
    .refine((plans) => new Set(plans.map((plan) => plan.plan.toLowerCase())).size === plans.length)
    .refine((plans) => plans.some((plan) => plan.isActive))
    .refine((plans) => plans.filter((plan) => plan.isPopular).length <= 1 && plans.every((plan) => !plan.isPopular || plan.isActive)),
  subscriptionTaxPercent: z.coerce.number().min(0).max(100),
  subscriptionGstPercent: z.coerce.number().min(0).max(100),
}).strict();

async function getOrCreateBillingSettings() {
  await connectDB();
  let settings = await PlatformSetting.findOne({ key: "billing" });
  if (settings) return settings;

  try {
    return await PlatformSetting.create({ key: "billing" });
  } catch (error) {
    if (error.code !== 11000) throw error;
    settings = await PlatformSetting.findOne({ key: "billing" });
    if (!settings) throw error;
    return settings;
  }
}

export async function GET() {
  const { user, status } = await getSuperAdmin();
  if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
  const settings = await getOrCreateBillingSettings();
  const subscriptionPlans = normalizeSubscriptionPlans(settings.subscriptionPlans, settings.subscriptionBaseAmount);
  // Reconcile old monthly-only records and keep every plan stored in MongoDB.
  settings.subscriptionPlans = subscriptionPlans;
  await settings.save();
  return NextResponse.json({ success: true, data: { ...settings.toObject(), subscriptionPlans } });
}

export async function PATCH(request) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = schema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid billing settings" }, { status: 400 });
    const monthlyPlan = validation.data.subscriptionPlans.find((plan) => plan.plan.toLowerCase() === "monthly") || validation.data.subscriptionPlans[0];
    const settings = await getOrCreateBillingSettings();
    settings.subscriptionPlans = validation.data.subscriptionPlans;
    settings.subscriptionBaseAmount = monthlyPlan.amount;
    settings.subscriptionTaxPercent = validation.data.subscriptionTaxPercent;
    settings.subscriptionGstPercent = validation.data.subscriptionGstPercent;
    await settings.save();
    const savedSettings = settings.toObject();
    return NextResponse.json({
      success: true,
      data: {
        ...savedSettings,
        subscriptionPlans: normalizeSubscriptionPlans(savedSettings.subscriptionPlans, savedSettings.subscriptionBaseAmount),
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message || "Unable to save billing settings" }, { status: 500 });
  }
}
