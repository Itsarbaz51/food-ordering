export const defaultSubscriptionPlans = (monthlyAmount = 0) => [
  { plan: "daily", amount: 0, durationDays: 1, isActive: false, isPopular: false },
  { plan: "monthly", amount: Number(monthlyAmount ?? 0), durationDays: 30, isActive: Number(monthlyAmount ?? 0) > 0, isPopular: false },
  { plan: "yearly", amount: 0, durationDays: 365, isActive: false, isPopular: false },
];

export function normalizeSubscriptionPlans(plans, monthlyAmount = 0) {
  const defaults = defaultSubscriptionPlans(monthlyAmount);
  return defaults.map((fallback) => {
    const saved = plans?.find((item) => item.plan === fallback.plan);
    return saved
      ? { plan: fallback.plan, amount: Number(saved.amount), durationDays: Number(saved.durationDays || fallback.durationDays), isActive: saved.isActive !== false, isPopular: saved.isPopular === true }
      : fallback;
  });
}
