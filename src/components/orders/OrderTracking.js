"use client";

import { useCallback, useEffect, useState } from "react";

const STEPS = [
  { status: "pending", label: "Order Placed" },
  { status: "confirmed", label: "Order Accepted" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready to Serve" },
  { status: "served", label: "Served" },
  { status: "completed", label: "Completed" },
];

const formatCurrency = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);

export default function OrderTracking({
  restaurantSlug,
  trackingToken,
}) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/public/orders/${restaurantSlug}/tracking/${trackingToken}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch order");
      }

      setOrder(data.order);
      setError("");
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [restaurantSlug, trackingToken]);

  useEffect(() => {
    fetchOrder();

    const interval = setInterval(fetchOrder, 5000);

    return () => clearInterval(interval);
  }, [fetchOrder]);

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center">
        <p className="text-gray-500">Loading your order...</p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Order unavailable</h1>
          <p className="mt-2 text-gray-500">{error || "Order not found"}</p>
          <button
            onClick={fetchOrder}
            className="mt-4 rounded-lg bg-black px-5 py-2 text-white"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const currentIndex = STEPS.findIndex(
    (step) => step.status === order.orderStatus
  );

  const isCancelled = order.orderStatus === "cancelled";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-xl space-y-5">
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            {order.restaurant?.name}
          </p>

          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Order Tracking</h1>
              <p className="mt-1 text-sm text-gray-500">
                Order #{order.orderNumber}
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium capitalize text-blue-700">
              {order.orderStatus}
            </span>
          </div>

          <div className="mt-5 rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              Collection
            </p>
            <p className="font-semibold">{order.tableName || "Pickup"}</p>

            {order.estimatedPreparationTime > 0 && (
              <p className="mt-3 text-sm text-gray-600">
                Estimated preparation time:{" "}
                {order.estimatedPreparationTime} minutes
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Order Status</h2>

          {isCancelled ? (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
              This order has been cancelled.
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {STEPS.map((step, index) => {
                const completed = index <= currentIndex;

                return (
                  <div key={step.status} className="flex items-center gap-3">
                    <div
                      className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${
                        completed
                          ? "bg-green-600 text-white"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {completed ? "✓" : index + 1}
                    </div>

                    <p
                      className={
                        completed
                          ? "font-medium text-gray-900"
                          : "text-gray-400"
                      }
                    >
                      {trackingToken && step.status === "ready"
                        ? "Ready for Pickup"
                        : step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-5 text-xs text-gray-400">
            This page refreshes automatically every 5 seconds.
          </p>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Items</h2>

          <div className="mt-4 space-y-4">
            {order.items?.map((item, index) => (
              <div
                key={`${item.productId || item.name}-${index}`}
                className="flex justify-between gap-4"
              >
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-gray-500">
                    Qty: {item.quantity}
                  </p>
                </div>

                <p className="font-medium">
                  {formatCurrency(item.total)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Tax</span>
              <span>{formatCurrency(order.taxAmount)}</span>
            </div>

            <div className="flex justify-between border-t pt-3 text-base font-bold">
              <span>Total</span>
              <span>
                {formatCurrency(
                  order.totalAmount,
                  order.restaurant?.currency || "INR"
                )}
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
            Payment:{" "}
            <span className="font-medium uppercase">
              {order.paymentMethod}
            </span>
            {" · "}
            <span className="capitalize">{order.paymentStatus}</span>
          </div>

          {order.paymentMethod === "online" && order.paymentStatus === "pending" && order.upiPaymentUrl && (
            <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
              <p className="font-semibold text-orange-900">Complete your UPI payment</p>
              <p className="mt-1 text-sm text-orange-800">Pay {formatCurrency(order.totalAmount)} to {order.restaurant?.name}. The restaurant will confirm it after checking the payment.</p>
              <a href={order.upiPaymentUrl} className="mt-3 inline-flex rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Open UPI app</a>
            </div>
          )}

          {order.specialInstructions && (
            <p className="mt-3 text-sm text-gray-600">
              Instructions: {order.specialInstructions}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
