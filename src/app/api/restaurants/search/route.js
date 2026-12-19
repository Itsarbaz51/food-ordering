import { NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import Restaurant from "@/models/Restaurant";
import Subscription from "@/models/Subscription";

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim();

  if (!query || query.length < 2) {
    return NextResponse.json({ success: true, data: { restaurants: [] } });
  }

  try {
    await connectDB();

    const subscribedRestaurantIds = await Subscription.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$restaurantId", status: { $first: "$status" }, endDate: { $first: "$endDate" } } },
      { $match: { status: { $in: ["trial", "active"] }, endDate: { $gt: new Date() } } },
      { $project: { _id: 1 } },
    ]).then((items) => items.map((item) => item._id));
    if (!subscribedRestaurantIds.length) {
      return NextResponse.json({ success: true, data: { restaurants: [] } });
    }

    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const restaurants = await Restaurant.find({
      isActive: true,
      _id: { $in: subscribedRestaurantIds },
      $or: [
        { name: { $regex: escapedQuery, $options: "i" } },
        { "address.city": { $regex: escapedQuery, $options: "i" } },
      ],
    })
      .select("name slug description logo address.city")
      .sort({ name: 1 })
      .limit(20)
      .lean();

    return NextResponse.json({ success: true, data: { restaurants } });
  } catch (error) {
    console.error("Public Restaurant Search Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to search restaurants" },
      { status: 500 },
    );
  }
}
