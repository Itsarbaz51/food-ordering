import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Subscription from "@/models/Subscription";
import Restaurant from "@/models/Restaurant";
import { getSuperAdmin } from "@/lib/admin-access";

const createSchema = z.object({
  restaurantId: z.string().refine((value) => mongoose.isValidObjectId(value)),
}).strict();

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const [subscriptions, restaurants] = await Promise.all([
      Subscription.find().populate("restaurantId", "name slug isActive subscriptionStatus").sort({ createdAt: -1 }).lean(),
      Restaurant.find().select("_id name slug subscriptionStatus").sort({ name: 1 }).lean(),
    ]);
    const existingRestaurantIds = new Set(subscriptions.map((subscription) => subscription.restaurantId?._id?.toString()).filter(Boolean));
    const missingSubscriptions = restaurants
      .filter((restaurant) => !existingRestaurantIds.has(restaurant._id.toString()))
      .map((restaurant) => ({ ...restaurant, _id: restaurant._id.toString() }));
    return NextResponse.json({ success: true, data: subscriptions, missingSubscriptions });
  } catch (error) {
    console.error("Admin subscriptions error:", error);
    return NextResponse.json({ success: false, message: "Unable to load subscriptions" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });

    const validation = createSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Select a valid restaurant" }, { status: 400 });

    const restaurant = await Restaurant.findById(validation.data.restaurantId).select("name subscriptionStatus");
    if (!restaurant) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });

    let subscription = await Subscription.findOne({ restaurantId: restaurant._id }).sort({ createdAt: -1 });
    if (!subscription) {
      const startDate = new Date();
      const trialEndsAt = new Date(startDate);
      trialEndsAt.setDate(trialEndsAt.getDate() + 14);
      subscription = await Subscription.create({
        restaurantId: restaurant._id,
        plan: "trial",
        status: "trial",
        amount: 0,
        durationDays: 14,
        startDate,
        endDate: trialEndsAt,
        trialEndsAt,
      });
    }

    restaurant.subscriptionStatus = subscription.status;
    await restaurant.save();

    return NextResponse.json({ success: true, data: subscription }, { status: 201 });
  } catch (error) {
    console.error("Create admin subscription error:", error);
    return NextResponse.json({ success: false, message: "Unable to create subscription" }, { status: 500 });
  }
}
