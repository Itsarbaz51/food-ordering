import Payment from "@/models/Payment";

// Daily pricing is a first purchase offer. Legacy subscription payments are
// recognized through subscriptionMonths when they predate subscriptionPlan.
export async function canUseDailySubscription(restaurantId) {
  const previousSubscriptionPayment = await Payment.exists({
    restaurantId,
    provider: "razorpay",
    status: { $in: ["paid", "refunded"] },
    $or: [
      { subscriptionPlan: { $in: ["daily", "monthly", "yearly"] } },
      { subscriptionMonths: { $gte: 1 } },
    ],
  });

  return !previousSubscriptionPayment;
}

export async function isNewSubscriptionCustomer(restaurantId) {
  return !(await Payment.exists({ restaurantId, provider: "razorpay", status: { $in: ["paid", "refunded"] }, $or: [{ subscriptionPlan: { $exists: true, $ne: null } }, { subscriptionMonths: { $gte: 1 } }] }));
}
