import cron from "node-cron";

const CRON_KEY = Symbol.for("food-ordering.subscription-reminder-cron");

export function startSubscriptionReminderCron() {
  if (globalThis[CRON_KEY] || process.env.DISABLE_SUBSCRIPTION_CRON === "true") return;

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const task = cron.schedule("*/10 * * * * *", async () => {
    try {
      const response = await fetch(`${appUrl}/api/cron/subscription-reminders`, {
        headers: process.env.CRON_SECRET ? { Authorization: `Bearer ${process.env.CRON_SECRET}` } : {},
        cache: "no-store",
      });
      if (!response.ok) console.error("Subscription reminder cron failed:", response.status, await response.text());
    } catch (error) {
      console.error("Subscription reminder cron request failed:", error);
    }
  });

  globalThis[CRON_KEY] = task;
  console.info("Subscription reminder cron scheduled to run every 10 seconds");
}
