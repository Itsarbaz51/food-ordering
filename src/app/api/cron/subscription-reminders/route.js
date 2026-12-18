import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import User from "@/models/User";
import { sendSubscriptionExpiryReminderEmail } from "@/lib/mailer";
import SubscriptionReminderLog from "@/models/SubscriptionReminderLog";

export const instant = false;

export async function GET(request) {
  // console.log(process.env.CRON_SECRET, request.cookies.get("restaurant_token"));
  // if (process.env.CRON_SECRET && request.cookies.get("restaurant_token") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  try {
    await connectDB();
    const now = new Date();
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    const limit = new Date(start); limit.setDate(limit.getDate() + 10); limit.setHours(23, 59, 59, 999);
    const subscriptions = await Subscription.find({
      endDate: { $gte: start, $lte: limit },
      $or: [{ status: { $in: ["trial", "active"] } }, { status: { $exists: false } }],
    });
    const sent = [];
    for (const subscription of subscriptions) {
      const end = new Date(subscription.endDate);
      const endDay = new Date(end); endDay.setHours(0, 0, 0, 0);
      const daysLeft = Math.round((endDay.getTime() - start.getTime()) / 86400000);
      const reminderDay = [10, 5, 2, 1, 0].find((day) => daysLeft <= day);
      if (reminderDay === undefined) continue;
      const key = `${reminderDay}:${endDay.toISOString().slice(0, 10)}`;
      const reminderKeys = Array.isArray(subscription.expiryReminderKeys) ? subscription.expiryReminderKeys : [];
      if (reminderKeys.includes(key) || await SubscriptionReminderLog.exists({ subscriptionId: subscription._id, reminderKey: key, status: "sent" })) continue;
      const restaurant = await Restaurant.findById(subscription.restaurantId).select("name ownerId").lean();
      const owner = await User.findOne({ restaurantId: subscription.restaurantId, role: "owner", isActive: true }).select("name email").lean()
        || await User.findOne({ _id: restaurant.ownerId, role: "owner", isActive: true }).select("name email").lean();
      if (!restaurant || !owner) continue;
      try {
        const result = await sendSubscriptionExpiryReminderEmail({ owner, restaurant, subscription, daysLeft });
        if (result.sent) { await SubscriptionReminderLog.create({ subscriptionId: subscription._id, restaurantId: subscription.restaurantId, ownerEmail: owner.email, daysLeft, reminderKey: key, status: "sent" }); subscription.expiryReminderKeys = reminderKeys; subscription.expiryReminderKeys.push(key); await subscription.save(); sent.push({ restaurantId: subscription.restaurantId.toString(), daysLeft }); }
        else await SubscriptionReminderLog.create({ subscriptionId: subscription._id, restaurantId: subscription.restaurantId, ownerEmail: owner.email, daysLeft, reminderKey: key, status: "failed", error: result.reason || "Email was not sent" });
      } catch (error) {
        await SubscriptionReminderLog.create({ subscriptionId: subscription._id, restaurantId: subscription.restaurantId, ownerEmail: owner.email, daysLeft, reminderKey: key, status: "failed", error: error.message || "Email send failed" });
      }
    }
    return NextResponse.json({ success: true, sent });
  } catch (error) {
    console.error("Subscription reminder error:", error);
    return NextResponse.json({
      success: false,
      message: "Unable to send subscription reminders",
      ...(process.env.NODE_ENV !== "production" ? { error: error.message } : {}),
    }, { status: 500 });
  }
}
