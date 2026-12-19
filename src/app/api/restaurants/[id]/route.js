import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

import User from "@/models/User";
import Restaurant from "@/models/Restaurant";

export async function GET(request, { params }) {
  try {
    const auth = await getAuthUser({ requireActiveSubscription: true });

    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid restaurant ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findById(auth.userId);

    if (!user || !user.isActive || user.role !== "owner") {
      return NextResponse.json(
        { success: false, message: "Access denied" },
        { status: 403 }
      );
    }

    const restaurant = await Restaurant.findOne({
      _id: id,
      ownerId: user._id,
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, message: "Restaurant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { restaurant },
    });
  } catch (error) {
    console.error("Restaurant GET by ID Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch restaurant" },
      { status: 500 }
    );
  }
}