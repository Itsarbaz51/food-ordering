import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import Order from "@/models/Order";
import Payment from "@/models/Payment";
import { connectDB } from "@/lib/db";
import QRCode from "qrcode";
import { hasActiveRestaurantSubscription } from "@/lib/subscription-access";

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { restaurantSlug, trackingToken } = await params;
    const restaurant = await Restaurant.findOne({
      slug: restaurantSlug,
      isActive: true,
    }).select("name logo currency");

    if (!restaurant || !(await hasActiveRestaurantSubscription(restaurant._id))) {
      return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
    }

    const order = await Order.findOne({
      restaurantId: restaurant._id,
      trackingToken,
    }).select("orderNumber tableId orderType deliveryAddress items subtotal taxAmount discountAmount totalAmount paymentMethod paymentStatus orderStatus estimatedPreparationTime specialInstructions createdAt acceptedAt preparingAt readyAt completedAt").populate("tableId", "tableName tableNumber");

    if (!order) {
      return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
    }

    const payment = await Payment.findOne({
      restaurantId: restaurant._id,
      orderId: order._id,
    }).select("method status amount receiverUpiId receiverName manualReference transactionId").lean();
    const upiPaymentUrl = payment?.method === "online" && payment.receiverUpiId
      ? `upi://pay?pa=${encodeURIComponent(payment.receiverUpiId)}&pn=${encodeURIComponent(payment.receiverName || restaurant.name)}&am=${encodeURIComponent(payment.amount.toFixed(2))}&cu=INR&tn=${encodeURIComponent(order.orderNumber)}`
      : "";
    const upiQrCode = upiPaymentUrl ? await QRCode.toDataURL(upiPaymentUrl, { width: 240, margin: 2 }) : "";

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        orderType: order.orderType === "dine_in" && !order.tableId ? "takeaway" : order.orderType,
        deliveryAddress: order.deliveryAddress,
        items: order.items,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        discountAmount: order.discountAmount,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentReference: payment?.manualReference || payment?.transactionId || "",
        upiPaymentUrl,
        upiQrCode,
        orderStatus: order.orderStatus,
        estimatedPreparationTime: order.estimatedPreparationTime,
        specialInstructions: order.specialInstructions,
        createdAt: order.createdAt,
        acceptedAt: order.acceptedAt,
        preparingAt: order.preparingAt,
        readyAt: order.readyAt,
        completedAt: order.completedAt,
        tableName: order.tableId ? order.tableId.tableName || `Table ${order.tableId.tableNumber || ""}`.trim() : "",
        tableNumber: order.tableId?.tableNumber || "",
        restaurant,
      },
    });
  } catch (error) {
    console.error("Public order tracking error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch order" }, { status: 500 });
  }
}
