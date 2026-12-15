import { NextResponse } from "next/server";
import Expense from "@/models/Expense";
import Staff from "@/models/Staff";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { createExpenseSchema } from "@/validations/expense.validation";

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager", "cashier"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const params = new URL(request.url).searchParams;
    const filter = { restaurantId: user.restaurantId };
    if (params.get("category")) filter.category = params.get("category");
    if (params.get("from") || params.get("to")) {
      filter.expenseDate = {};
      if (params.get("from")) filter.expenseDate.$gte = new Date(params.get("from"));
      if (params.get("to")) {
        const to = new Date(params.get("to"));
        to.setUTCHours(23, 59, 59, 999);
        filter.expenseDate.$lte = to;
      }
    }
    const expenses = await Expense.find(filter).populate("staffId", "name role").sort({ expenseDate: -1 }).limit(500).lean();
    return NextResponse.json({ success: true, data: expenses });
  } catch (error) {
    console.error("Get expenses error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch expenses" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = createExpenseSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid expense details", errors: validation.error.flatten() }, { status: 400 });
    const data = validation.data;
    if (data.staffId) {
      const staff = await Staff.findOne({ _id: data.staffId, restaurantId: user.restaurantId, isActive: true });
      if (!staff) return NextResponse.json({ success: false, message: "Staff member not found" }, { status: 400 });
    }
    const expense = await Expense.create({ ...data, restaurantId: user.restaurantId, createdBy: user._id });
    return NextResponse.json({ success: true, data: expense }, { status: 201 });
  } catch (error) {
    console.error("Create expense error:", error);
    return NextResponse.json({ success: false, message: "Unable to create expense" }, { status: 500 });
  }
}
