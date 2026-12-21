"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function CheckoutForm({ restaurantSlug, initialTableNumber = "", initialQrToken = "" }) {
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const tableNumber = initialTableNumber;
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [orderType, setOrderType] = useState(initialTableNumber ? "dine_in" : "takeaway");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [upiEnabled, setUpiEnabled] = useState(false);
  const [locationCheckEnabled, setLocationCheckEnabled] = useState(false);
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
      .then((result) => {
        const restaurant = result.data?.restaurant;
        setUpiEnabled(Boolean(restaurant?.paymentDetails?.upiEnabled && restaurant?.paymentDetails?.upiId && restaurant?.paymentDetails?.payeeName));
        setLocationCheckEnabled(Number(restaurant?.location?.radiusMeters || 0) > 0 && Number.isFinite(restaurant?.location?.latitude) && Number.isFinite(restaurant?.location?.longitude));
      })
      .catch(() => { setUpiEnabled(false); setLocationCheckEnabled(false); });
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

      const customerLocation = locationCheckEnabled ? await new Promise((resolve, reject) => {
        try {
          const savedLocation = JSON.parse(sessionStorage.getItem("restaurant-customer-location") || "null");
          if (Number.isFinite(savedLocation?.latitude) && Number.isFinite(savedLocation?.longitude)) return resolve(savedLocation);
        } catch {}
        if (!navigator.geolocation) return reject(new Error("This device does not support location access."));
        navigator.geolocation.getCurrentPosition(
          (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
          () => reject(new Error("Allow location access to place an order at this restaurant.")),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
      }) : undefined;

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
            ...(orderType === "dine_in" ? { qrToken: initialQrToken } : {}),
            ...(orderType === "delivery" ? { deliveryAddress: deliveryAddress.trim() } : {}),
            specialInstructions,
            paymentMethod,
            ...(customerLocation ? { customerLocation } : {}),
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
    <main className="min-h-screen bg-[#fffaf3] px-4 py-8 text-[#202219] sm:py-12">
      <div className="checkout-card relative mx-auto max-w-xl rounded-[2rem] border border-[#eee5d7] bg-white p-5 shadow-[0_18px_55px_rgba(32,34,25,.08)] sm:p-8">
        <div className="checkout-orbit checkout-orbit-one" aria-hidden="true">✦</div><div className="checkout-orbit checkout-orbit-two" aria-hidden="true">🍽</div>
        <Link href={`/r/${encodeURIComponent(restaurantSlug)}`} className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e5dfd4] px-3 py-2 text-sm font-bold text-[#56584e] transition hover:-translate-x-0.5 hover:border-[#e9582a] hover:text-[#e9582a]"><ArrowLeft size={16} /> Back to menu</Link>
        <div className="mb-6"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Almost there</p><h1 className="mt-2 text-3xl font-black">Checkout</h1>
        <p className="mt-1 text-sm text-[#73746a]">
          Enter your details to place your food order.
        </p></div>
        {locationCheckEnabled && <p className="mb-4 rounded-xl bg-blue-50 p-3 text-xs text-blue-900">Your location was checked when you opened the menu. The restaurant checks the service radius again before accepting takeaway, dine-in, or delivery orders.</p>}

        <div className="checkout-summary rounded-2xl border border-[#eee5d7] bg-[#faf8f3] p-4">
          <h2 className="font-black">Order summary</h2>

          {cart.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">
              Your cart is empty.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.productId}
                    className="flex justify-between gap-3 border-b border-[#eee5d7] pb-2 text-sm last:border-0 last:pb-0"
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
          <div className="rounded-2xl border border-[#f0d8bd] bg-[#fff7e7] p-4 text-sm text-[#77551b]">
            <p className="font-black">How would you like your order?</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {orderOptions.map(([value, label]) => <label key={value} className={`cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-bold transition ${orderType === value ? "border-[#e9582a] bg-white text-[#e9582a] shadow-sm" : "border-[#f0d8bd] hover:bg-white"}`}><input type="radio" name="orderType" value={value} checked={orderType === value} onChange={() => setOrderType(value)} className="sr-only" />{label}</label>)}
            </div>
            {orderType === "dine_in" && <p className="mt-3 text-xs">{tableNumber ? `Table ${tableNumber} selected from QR code.` : "Scan a table QR code to order dine-in."}</p>}
          </div>

          {orderType === "delivery" && <div><label className="mb-1 block text-sm font-bold text-[#56584e]">Delivery address</label><textarea required maxLength={300} rows={3} value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="House/flat, street, area, city" className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 outline-none transition focus:border-[#e9582a] focus:ring-4 focus:ring-[#e9582a]/10" /></div>}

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
              className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 outline-none transition focus:border-[#e9582a] focus:ring-4 focus:ring-[#e9582a]/10"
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
              className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 outline-none transition focus:border-[#e9582a] focus:ring-4 focus:ring-[#e9582a]/10"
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
              className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 outline-none transition focus:border-[#e9582a] focus:ring-4 focus:ring-[#e9582a]/10"
            />
          </div>

          <div className="rounded-2xl border border-[#eee5d7] bg-white p-4">
            <p className="font-black">Payment method</p>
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
            <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || cart.length === 0}
            className="w-full rounded-xl bg-[#e9582a] py-3.5 font-black text-white shadow-lg shadow-[#e9582a]/20 transition hover:-translate-y-0.5 hover:bg-[#cf4821] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Placing order..." : "Place Order"}
          </button>
        </form>
      </div>
    </main>
  );
}
