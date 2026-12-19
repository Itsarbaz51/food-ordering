import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Expense from "@/models/Expense";
import Staff from "@/models/Staff";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { updateExpenseSchema } from "@/validations/expense.validation";

export async function PATCH(request, { params }) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid expense ID" }, { status: 400 });
    const validation = updateExpenseSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid expense details", errors: validation.error.flatten() }, { status: 400 });
    const data = validation.data;
    if (data.staffId) {
      const staff = await Staff.findOne({ _id: data.staffId, restaurantId: user.restaurantId, isActive: true });
      if (!staff) return NextResponse.json({ success: false, message: "Staff member not found" }, { status: 400 });
    }
    const expense = await Expense.findOneAndUpdate({ _id: id, restaurantId: user.restaurantId }, { $set: data }, { returnDocument: "after", runValidators: true });
    if (!expense) return NextResponse.json({ success: false, message: "Expense not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: expense });
  } catch (error) {
    console.error("Update expense error:", error);
    return NextResponse.json({ success: false, message: "Unable to update expense" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, message: "Invalid expense ID" }, { status: 400 });
    const expense = await Expense.findOneAndDelete({ _id: id, restaurantId: user.restaurantId });
    if (!expense) return NextResponse.json({ success: false, message: "Expense not found" }, { status: 404 });
    return NextResponse.json({ success: true, message: "Expense deleted" });
  } catch (error) {
    console.error("Delete expense error:", error);
    return NextResponse.json({ success: false, message: "Unable to delete expense" }, { status: 500 });
  }
}
