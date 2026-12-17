import { NextResponse } from "next/server";
import Order from "@/models/Order";
import Expense from "@/models/Expense";
import Customer from "@/models/Customer";
import { getRestaurantUser } from "@/lib/restaurant-access";

export async function GET(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const params = new URL(request.url).searchParams;
    const allTime = params.get("all") === "true";
    const from = params.get("from") ? new Date(params.get("from")) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const to = params.get("to") ? new Date(params.get("to")) : new Date();
    if (!allTime && (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to)) {
      return NextResponse.json({ success: false, message: "Invalid date range" }, { status: 400 });
    }
    if (!allTime) to.setUTCHours(23, 59, 59, 999);
    const range = allTime ? null : { $gte: from, $lte: to };
    const [orders, expenses, customerCount] = await Promise.all([
      Order.find({ restaurantId: user.restaurantId, ...(range ? { createdAt: range } : {}) }).select("totalAmount orderStatus paymentStatus createdAt").lean(),
      Expense.find({ restaurantId: user.restaurantId, ...(range ? { expenseDate: range } : {}) }).select("amount category expenseDate").lean(),
      Customer.countDocuments({ restaurantId: user.restaurantId, isActive: true, ...(range ? { createdAt: range } : {}) }),
    ]);
    const activeOrders = orders.filter((order) => order.orderStatus !== "cancelled");
    const cancelledOrders = orders.filter((order) => order.orderStatus === "cancelled");
    const sales = activeOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const paidSales = activeOrders.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.totalAmount, 0);
    const pendingSales = activeOrders.filter((order) => order.paymentStatus === "pending").reduce((sum, order) => sum + order.totalAmount, 0);
    const expenseTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const byDay = new Map();
    for (const order of activeOrders) {
      const key = new Date(order.createdAt).toISOString().slice(0, 10);
      const current = byDay.get(key) || { date: key, orders: 0, sales: 0 };
      current.orders += 1;
      current.sales += order.totalAmount;
      byDay.set(key, current);
    }
    return NextResponse.json({
      success: true,
      data: {
        summary: {
          orders: activeOrders.length,
          sales,
          expenses: expenseTotal,
          netBeforeProductCosts: sales,
          customers: customerCount,
          paidOrders: activeOrders.filter((order) => order.paymentStatus === "paid").length,
          pendingPayments: activeOrders.filter((order) => order.paymentStatus === "pending").length,
          paidSales,
          pendingSales,
          cancelledOrders: cancelledOrders.length,
          cancelledAmount: cancelledOrders.reduce((sum, order) => sum + order.totalAmount, 0),
        },
        days: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
        expenses: expenses.reduce((map, expense) => {
          map[expense.category] = (map[expense.category] || 0) + expense.amount;
          return map;
        }, {}),
      },
    });
  } catch (error) {
    console.error("Get report error:", error);
    return NextResponse.json({ success: false, message: "Unable to generate report" }, { status: 500 });
  }
}
