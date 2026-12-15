"use client";

import { useEffect, useState } from "react";

export default function CheckoutForm({ restaurantSlug, initialTableNumber = "" }) {
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const tableNumber = initialTableNumber;
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [orderType, setOrderType] = useState(initialTableNumber ? "dine_in" : "takeaway");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [upiEnabled, setUpiEnabled] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const orderOptions = tableNumber
    ? [["dine_in", "Dine-in"]]
    : [["takeaway", "Takeaway"], ["delivery", "Delivery"]];

  useEffect(() => {
    try {
      const savedCart = JSON.parse(
        sessionStorage.getItem("restaurant-cart") || "[]"
      );

      // Restore the cart from browser storage on checkout load.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCart(Array.isArray(savedCart) ? savedCart : []);
    } catch {
      setCart([]);
    }
  }, []);

  useEffect(() => {
    fetch(`/api/public/menu/${encodeURIComponent(restaurantSlug)}/web`)
      .then((response) => response.json())
      .then((result) => setUpiEnabled(Boolean(result.data?.restaurant?.paymentDetails?.upiEnabled && result.data?.restaurant?.paymentDetails?.upiId && result.data?.restaurant?.paymentDetails?.payeeName)))
      .catch(() => setUpiEnabled(false));
  }, [restaurantSlug]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!cart.length) {
      setError("Your cart is empty. Please add products first.");
      return;
    }

    if (orderType === "dine_in" && !tableNumber) {
      setError("Please scan the table QR code to place an order.");
      return;
    }

    if (orderType === "delivery" && !deliveryAddress.trim()) {
      setError("Please enter your delivery address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `/api/public/orders/${encodeURIComponent(restaurantSlug)}/web`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerName,
            customerPhone,
            orderType,
            ...(orderType === "dine_in" ? { tableNumber } : {}),
            ...(orderType === "delivery" ? { deliveryAddress: deliveryAddress.trim() } : {}),
            specialInstructions,
            paymentMethod,
            items: cart.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              notes: item.notes || "",
            })),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Order placement failed");
      }

      sessionStorage.removeItem("restaurant-cart");

      window.location.href = `/r/${encodeURIComponent(restaurantSlug)}/order/${result.data.trackingToken}`;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter your details to place your food order.
        </p>

        <div className="mt-6 rounded-xl bg-gray-50 p-4">
          <h2 className="font-semibold">Order summary</h2>

          {cart.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">
              Your cart is empty.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium">
                    {item.quantity} item(s)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-800">
            <p className="font-semibold">How would you like your order?</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {orderOptions.map(([value, label]) => <label key={value} className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-semibold ${orderType === value ? "border-orange-500 bg-white" : "border-orange-100"}`}><input type="radio" name="orderType" value={value} checked={orderType === value} onChange={() => setOrderType(value)} className="sr-only" />{label}</label>)}
            </div>
            {orderType === "dine_in" && <p className="mt-3 text-xs">{tableNumber ? `Table ${tableNumber} selected from QR code.` : "Scan a table QR code to order dine-in."}</p>}
          </div>

          {orderType === "delivery" && <div><label className="mb-1 block text-sm font-medium">Delivery address</label><textarea required maxLength={300} rows={3} value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="House/flat, street, area, city" className="w-full rounded-lg border px-4 py-3 outline-none focus:border-orange-500" /></div>}

          <div>
            <label className="mb-1 block text-sm font-medium">
              Customer name
            </label>
            <input
              required
              minLength={2}
              maxLength={80}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Mobile number
            </label>
            <input
              required
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={customerPhone}
              onChange={(event) =>
                setCustomerPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="10-digit mobile number"
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Special instructions (optional)
            </label>
            <textarea
              maxLength={500}
              rows={3}
              value={specialInstructions}
              onChange={(event) =>
                setSpecialInstructions(event.target.value)
              }
              placeholder="Less spicy, no onion, etc."
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-orange-500"
            />
          </div>

          <div className="rounded-xl border p-4">
            <p className="font-semibold">Payment method</p>
            <label className="mt-3 flex items-center gap-3 text-sm">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={paymentMethod === "cod"}
                onChange={() => setPaymentMethod("cod")}
                className="accent-orange-600"
              />
              {orderType === "delivery" ? "Cash on delivery" : "Pay at restaurant"}
            </label>
            {upiEnabled && (
              <label className="mt-3 flex items-start gap-3 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={paymentMethod === "online"}
                  onChange={() => setPaymentMethod("online")}
                  className="mt-1 accent-orange-600"
                />
                <span>Pay online by UPI <span className="block text-xs text-gray-500">Your UPI app will open after placing the order. Restaurant staff confirms your payment.</span></span>
              </label>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || cart.length === 0}
            className="w-full rounded-xl bg-orange-600 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Placing order..." : "Place Order"}
          </button>
        </form>
      </div>
    </main>
  );
}
