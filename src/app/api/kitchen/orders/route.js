import { NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import { hasPermission } from "@/lib/permissions";

const ALLOWED_ROLES = ["owner", "manager", "kitchen"];

export async function GET(request) {
  try {
    await connectDB();

    const auth = await getAuthUser({ requireActiveSubscription: true });

    if (!auth?.userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await User.findById(auth.userId).select(
      "role restaurantId isActive permissions"
    );

    if (
      !user ||
      !user.isActive ||
      !ALLOWED_ROLES.includes(user.role) ||
      !user.restaurantId
    ) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    if (!hasPermission(user, "kitchen")) {
      return NextResponse.json({ success: false, message: "You do not have kitchen permission" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "active";

    const filter = {
      restaurantId: user.restaurantId,
    };

    if (status === "active") {
      filter.orderStatus = {
        $in: ["pending", "confirmed", "preparing", "ready", "served"],
      };
    } else if (status !== "all") {
      const allowedStatuses = [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "served",
        "completed",
        "cancelled",
      ];

      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, message: "Invalid status filter" },
          { status: 400 }
        );
      }

      filter.orderStatus = status;
    }

    const orders = await Order.find(filter)
      .populate("tableId", "tableName tableNumber")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Kitchen orders GET error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch kitchen orders" },
      { status: 500 }
    );
  }
}
