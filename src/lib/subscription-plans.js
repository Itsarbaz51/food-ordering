export const defaultSubscriptionPlans = () => [];

export function normalizeSubscriptionPlans(plans, monthlyAmount = 0) {
  const source = Array.isArray(plans) && plans.length ? plans : defaultSubscriptionPlans(monthlyAmount);
  return source.map((item) => ({ plan: String(item.plan).trim(), amount: Number(item.amount), durationDays: Number(item.durationDays), isActive: item.isActive !== false, isPopular: item.isPopular === true, onlyNewUsers: item.onlyNewUsers === true })).filter((item) => item.plan && item.durationDays > 0);
}
