import { createHmac, timingSafeEqual } from "node:crypto";
import Payment from "@/models/Payment";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import PlatformSetting from "@/models/PlatformSetting";
import { normalizeSubscriptionPlans } from "@/lib/subscription-plans";

export function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay is not configured");
  return { keyId, keySecret };
}

export async function calculateSubscriptionPricing(selection = "monthly") {
  const settings = await PlatformSetting.findOne({ key: "billing" }).lean();
  const plans = normalizeSubscriptionPlans(settings?.subscriptionPlans, settings?.subscriptionBaseAmount);
  const isLegacyMonths = typeof selection === "number";
  const plan = isLegacyMonths ? "monthly" : selection;
  const selectedPlan = plans.find((item) => item.plan === plan);
  if (!selectedPlan || !selectedPlan.isActive) throw new Error("This subscription plan is currently unavailable");
  const baseAmount = Number(selectedPlan.amount) * (isLegacyMonths ? selection : 1);
  const tax = baseAmount * (Number(settings?.subscriptionTaxPercent ?? 2) / 100);
  const gst = tax * (Number(settings?.subscriptionGstPercent ?? 18) / 100);
  const total = Math.round((baseAmount + tax + gst) * 100) / 100;
  return { baseAmount, tax, gst, total, taxPercent: Number(settings?.subscriptionTaxPercent ?? 2), gstPercent: Number(settings?.subscriptionGstPercent ?? 18), monthlyAmount: Number(settings?.subscriptionBaseAmount ?? 0), plan, durationDays: selectedPlan.durationDays * (isLegacyMonths ? selection : 1), plans: plans.filter((item) => item.isActive) };
}

export async function razorpayRequest(path, { method = "GET", body } = {}) {
  const { keyId, keySecret } = getRazorpayCredentials();
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.description || "Razorpay request failed");
    error.status = response.status;
    throw error;
  }
  return data;
}

export function verifyCheckoutSignature(orderId, paymentId, signature) {
  const { keySecret } = getRazorpayCredentials();
  const expected = createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  let actual;
  try { actual = Buffer.from(signature, "hex"); } catch { return false; }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let actual;
  try { actual = Buffer.from(signature, "hex"); } catch { return false; }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function activatePaidSubscription(payment) {
  const alreadyApplied = await Subscription.exists({ paymentId: payment._id });
  if (alreadyApplied) return;

  const current = await Subscription.findOne({ restaurantId: payment.restaurantId }).sort({ createdAt: -1 });
  const now = new Date();
  const periodStart = current?.endDate && current.endDate > now ? current.endDate : now;
  const periodEnd = new Date(periodStart);
  const plan = payment.subscriptionPlan || "monthly";
  const legacyDurationDays = plan === "daily" ? 1 : plan === "yearly" ? 365 : 30 * (payment.subscriptionMonths || 1);
  const durationDays = payment.subscriptionDurationDays || legacyDurationDays;
  periodEnd.setDate(periodEnd.getDate() + durationDays);

  const subscriptionData = {
    plan,
    status: "active",
    amount: payment.amount,
    durationDays,
    startDate: periodStart,
    endDate: periodEnd,
    trialEndsAt: null,
    cancelledAt: null,
    paymentId: payment._id,
    paymentMethod: "online",
  };

  if (current) {
    const claimed = await Subscription.findOneAndUpdate(
      { _id: current._id, paymentId: { $ne: payment._id } },
      { $set: subscriptionData },
      { returnDocument: "after", runValidators: true }
    );
    if (!claimed) return;
  } else {
    try {
      await Subscription.create({ restaurantId: payment.restaurantId, ...subscriptionData });
    } catch (error) {
      // A concurrent webhook/checkout can create the same restaurant period.
      if (error.code === 11000 || await Subscription.exists({ paymentId: payment._id })) return;
      throw error;
    }
  }

  await Restaurant.updateOne(
    { _id: payment.restaurantId },
    { $set: { subscriptionStatus: "active" } }
  );
}

export async function markRazorpayPaymentPaid(payment, paymentId, subscriptionDetails = {}) {
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "pending" },
    { $set: { status: "paid", transactionId: paymentId, paidAt: new Date(), ...subscriptionDetails } },
    { returnDocument: "after" }
  );
  if (updated) await activatePaidSubscription(updated);
  return updated;
}
