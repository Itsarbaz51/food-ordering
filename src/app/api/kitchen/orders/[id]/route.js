import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Order from "@/models/Order";
import Payment from "@/models/Payment";
import Table from "@/models/Table";

const updateSchema = z.object({
  orderStatus: z.enum([
    "confirmed",
    "preparing",
    "ready",
    "served",
    "completed",
    "cancelled",
  ]).optional(),
  estimatedPreparationTime: z.coerce.number().int().min(1).max(300).optional(),
  cancellationReason: z.string().trim().max(500).optional(),
}).strict().refine((data) => data.orderStatus || data.estimatedPreparationTime !== undefined, {
  message: "Provide an order status or preparation time",
});

const transitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "cancelled"],
  served: ["completed"],
  completed: [],
  cancelled: [],
};

const ACTIVE_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "served",
];

export async function PATCH(request, { params }) {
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
      "role restaurantId isActive"
    );

    if (
      !user ||
      !user.isActive ||
      !["owner", "manager", "kitchen"].includes(user.role) ||
      !user.restaurantId
    ) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid order update",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const order = await Order.findOne({
      _id: id,
      restaurantId: user.restaurantId,
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const nextStatus = validation.data.orderStatus;
    if (validation.data.estimatedPreparationTime !== undefined) {
      order.estimatedPreparationTime = validation.data.estimatedPreparationTime;
    }

    if (!nextStatus) {
      await order.save();
      return NextResponse.json({ success: true, message: "Preparation time updated", order: { id: order._id, estimatedPreparationTime: order.estimatedPreparationTime } });
    }

    const allowedNextStatuses = transitions[order.orderStatus] || [];

    if (!allowedNextStatuses.includes(nextStatus)) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot change order from ${order.orderStatus} to ${nextStatus}`,
        },
        { status: 400 }
      );
    }

    const now = new Date();

    order.orderStatus = nextStatus;
    if (nextStatus === "cancelled") order.cancellationReason = validation.data.cancellationReason || "";

    if (nextStatus === "cancelled" && order.paymentStatus === "pending") {
      order.paymentStatus = "cancelled";
      await Payment.updateMany(
        { orderId: order._id, restaurantId: user.restaurantId, status: "pending" },
        { $set: { status: "cancelled", failureReason: "Order cancelled" } }
      );
    }

    if (nextStatus === "confirmed") order.acceptedAt = now;
    if (nextStatus === "preparing") order.preparingAt = now;
    if (nextStatus === "ready") order.readyAt = now;
    if (nextStatus === "completed") order.completedAt = now;

    await order.save();

    // Release the table only when no other active order exists.
    if (["completed", "cancelled"].includes(nextStatus)) {
      const otherActiveOrder = await Order.exists({
        _id: { $ne: order._id },
        restaurantId: user.restaurantId,
        tableId: order.tableId,
        orderStatus: { $in: ACTIVE_STATUSES },
      });

      if (!otherActiveOrder) {
        await Table.updateOne(
          {
            _id: order.tableId,
            restaurantId: user.restaurantId,
          },
          { $set: { status: "available" } }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: nextStatus === "cancelled" && order.paymentStatus === "paid"
        ? "Order cancelled. Payment was already received; refund it manually if needed."
        : nextStatus === "cancelled"
          ? "Order and pending payment cancelled"
          : "Order status updated",
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        acceptedAt: order.acceptedAt,
        preparingAt: order.preparingAt,
        readyAt: order.readyAt,
        completedAt: order.completedAt,
      },
    });
  } catch (error) {
    console.error("Kitchen order PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update order" },
      { status: 500 }
    );
  }
}
