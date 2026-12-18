export async function register() {
  // if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startSubscriptionReminderCron } = await import("@/lib/subscription-reminder-cron");
    startSubscriptionReminderCron();
  // }
}
