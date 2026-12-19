import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Table from "@/models/Table";
import Order from "@/models/Order";
import { updateTableSchema } from "@/validations/table.validation";

async function getOwner(auth) {
  if (!auth?.userId) return null;

  const user = await User.findById(auth.userId);

  if (!user || !user.isActive || !["owner", "manager"].includes(user.role)) {
    return null;
  }

  return user;
}

export async function PATCH(request, { params }) {
  try {
    const auth = await getAuthUser({ requireActiveSubscription: true });

    if (!auth?.userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await getOwner(auth);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const validation = updateTableSchema.safeParse(await request.json());

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = validation.data;

    const table = await Table.findOne({
      _id: id,
      restaurantId: user.restaurantId,
    });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    if (data.tableNumber) {
      const duplicate = await Table.findOne({
        restaurantId: user.restaurantId,
        tableNumber: data.tableNumber,
        _id: { $ne: table._id },
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, message: "Table number already exists" },
          { status: 409 }
        );
      }
    }

    // Do not deactivate an occupied table.
    if (data.isActive === false && table.status === "occupied") {
      return NextResponse.json(
        { success: false, message: "Cannot deactivate an occupied table" },
        { status: 409 }
      );
    }

    Object.assign(table, data);
    await table.save();

    return NextResponse.json({
      success: true,
      message: "Table updated successfully",
      data: table,
    });
  } catch (error) {
    console.error("Update table error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update table" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const auth = await getAuthUser({ requireActiveSubscription: true });

    if (!auth?.userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await getOwner(auth);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid table ID" },
        { status: 400 }
      );
    }

    const table = await Table.findOne({
      _id: id,
      restaurantId: user.restaurantId,
    });

    if (!table) {
      return NextResponse.json(
        { success: false, message: "Table not found" },
        { status: 404 }
      );
    }

    const linkedOrder = await Order.exists({
      restaurantId: user.restaurantId,
      tableId: table._id,
    });

    if (linkedOrder) {
      return NextResponse.json(
        { success: false, message: "This table cannot be removed because it is linked to an order" },
        { status: 409 }
      );
    }

    await Table.deleteOne({ _id: table._id, restaurantId: user.restaurantId });

    return NextResponse.json({
      success: true,
      message: "Table removed successfully",
    });
  } catch (error) {
    console.error("Deactivate table error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to deactivate table" },
      { status: 500 }
    );
  }
}
