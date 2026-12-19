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

const formatRemaining = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
};

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);

function invoiceHtml(order, mode = "a4") {
  const currency = order.restaurant?.currency || "INR";
  const type = order.orderType === "delivery" ? "Delivery" : order.orderType === "takeaway" ? "Takeaway" : `Dine-in${order.tableNumber ? ` · Table ${order.tableNumber}` : ""}`;
  const items = (order.items || []).map((item) => `<tr><td>${escapeHtml(item.name)} × ${item.quantity}</td><td>${formatCurrency(item.total, currency)}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${escapeHtml(order.orderNumber)}</title><style>
    *{box-sizing:border-box}body{margin:0;background:#f5f5f5;color:#202219;font-family:Arial,sans-serif}.invoice{width:${mode === "thermal" ? "80mm" : "210mm"};min-height:${mode === "thermal" ? "auto" : "297mm"};margin:24px auto;padding:${mode === "thermal" ? "8mm 5mm" : "18mm"};background:#fff}h1{margin:0;font-size:${mode === "thermal" ? "22px" : "30px"}}h2{margin:8px 0 0;font-size:14px;color:#e9582a;text-transform:uppercase;letter-spacing:2px}.muted{color:#73746a;font-size:12px}.brand{color:#e9582a;font-size:11px;font-weight:700}.row{display:flex;justify-content:space-between;gap:16px}.line{border-top:1px solid #e5dfd4;margin:18px 0}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:8px 0;border-bottom:1px solid #eee}td:last-child{text-align:right;font-weight:bold}.total{font-size:18px;font-weight:800}.footer{margin-top:24px;padding:12px;background:#faf8f3;font-size:11px;color:#73746a}@page{size:${mode === "thermal" ? "80mm auto" : "A4"};margin:${mode === "thermal" ? "0" : "10mm"}}@media print{body{background:#fff}.invoice{margin:0;width:auto;min-height:0;padding:${mode === "thermal" ? "5mm" : "0"}}}</style></head><body><main class="invoice"><div class="row"><div><h1>${escapeHtml(order.restaurant?.name || "Restaurant")}</h1><h2>Order receipt</h2></div><div class="muted"><span class="brand">Developed by Tablyaxentralabs.in</span><br>${escapeHtml(order.orderNumber)}<br>${escapeHtml(new Date(order.createdAt).toLocaleString("en-IN"))}</div></div><div class="line"><div class="row muted"><span>Order type</span><strong>${escapeHtml(type)}</strong></div>${order.deliveryAddress ? `<p class="muted">Delivery address: ${escapeHtml(order.deliveryAddress)}</p>` : ""}${order.paymentReference ? `<p class="muted">Payment reference / UTR: <strong>${escapeHtml(order.paymentReference)}</strong></p>` : ""}</div><p class="muted">Customer order receipt · System generated</p><table><tbody>${items}</tbody></table><div class="line"><div class="row muted"><span>Subtotal</span><span>${formatCurrency(order.subtotal, currency)}</span></div><div class="row total" style="margin-top:10px"><span>Total</span><span>${formatCurrency(order.totalAmount, currency)}</span></div></div><div class="footer">Payment: ${escapeHtml(order.paymentMethod)} · ${escapeHtml(order.paymentStatus)}${order.paymentReference ? `<br>Reference / UTR: ${escapeHtml(order.paymentReference)}` : ""}<br>Thank you for ordering from ${escapeHtml(order.restaurant?.name || "us")}.</div></main></body></html>`;
}

export default function OrderTracking({
  restaurantSlug,
  trackingToken,
}) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [showInvoice, setShowInvoice] = useState(false);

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

  // Polling keeps the customer receipt current while the restaurant processes it.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrder();

    const interval = setInterval(fetchOrder, 5000);

    return () => clearInterval(interval);
  }, [fetchOrder]);

  useEffect(() => {
    const interval = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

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
  const preparationEnd = new Date(order.createdAt).getTime() + Number(order.estimatedPreparationTime || 0) * 60 * 1000;
  const remainingPreparation = Math.max(0, preparationEnd - clock);

  function printInvoice(mode) {
    const printWindow = window.open("", "_blank", "width=900,height=800");
    if (!printWindow) return;
    printWindow.document.write(invoiceHtml(order, mode));
    printWindow.document.close();
    printWindow.onload = () => { printWindow.focus(); printWindow.print(); };
  }

  function downloadInvoice() {
    const blob = new Blob([invoiceHtml(order)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `receipt-${order.orderNumber}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-[#fffaf3] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#202219] p-6 text-white shadow-[0_24px_70px_rgba(32,34,25,.18)] sm:p-9">
          <div className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-[#e9582a]/30 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#ffad8f]/20 blur-3xl" />
          <p className="text-sm font-semibold text-white/70">
            {order.restaurant?.name}
          </p>

          <div className="pointer-events-none absolute right-7 top-7 hidden h-24 w-24 place-items-center sm:grid">
            <div className="tracking-pulse absolute h-24 w-24 rounded-full bg-[#e9582a]/40 blur-xl" />
            <div className="tracking-float relative grid h-20 w-20 place-items-center rounded-[2rem] border border-white/20 bg-gradient-to-br from-[#ff875d] to-[#e9582a] text-4xl shadow-2xl">🍽️</div>
          </div>

          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Order Tracking</h1>
              <p className="mt-1 text-sm text-white/60">
                Order #{order.orderNumber}
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium capitalize text-blue-700">
              {order.orderStatus}
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">
              Collection
            </p>
            <p className="font-semibold">{order.orderType === "delivery" ? "Delivery" : order.orderType === "takeaway" ? "Takeaway" : `${order.tableName || "Table"}${order.tableNumber ? ` · ${order.tableNumber}` : ""}`}</p>
            {order.orderType === "delivery" && order.deliveryAddress && <p className="mt-1 text-sm text-white/60">{order.deliveryAddress}</p>}

            {order.estimatedPreparationTime > 0 && (
              <p className="mt-3 text-sm text-white/60">
                Preparation timer: <span className="font-bold text-orange-700">{remainingPreparation > 0 ? formatRemaining(remainingPreparation) : order.orderStatus === "pending" || order.orderStatus === "confirmed" || order.orderStatus === "preparing" ? "Due now" : "Ready"}</span>
              </p>
            )}
          </div>
        </section>

        <section className="rounded-[2rem] border border-[#eee5d7] bg-white p-6 shadow-[0_14px_40px_rgba(32,34,25,.06)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Live update</p>
          <h2 className="mt-2 text-2xl font-black text-[#202219]">Order Status</h2>

          {isCancelled ? (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
              This order has been cancelled.
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {STEPS.map((step, index) => {
                const completed = index <= currentIndex;
                const active = index === currentIndex;

                return (
                  <div key={step.status} className="flex items-center gap-3">
                    <div
                      className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${active ? "tracking-status-pulse bg-[#e9582a] text-white" : completed ? "bg-green-600 text-white" : "bg-gray-100 text-gray-400"}`}
                    >
                      {completed ? "✓" : index + 1}
                    </div>

                    <p
                      className={
                        active ? "font-black text-[#e9582a]" : completed ? "font-medium text-gray-900" : "text-gray-400"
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

        <section className="rounded-[2rem] border border-[#eee5d7] bg-white p-6 shadow-[0_14px_40px_rgba(32,34,25,.06)] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#e9582a]">Your selection</p>
          <h2 className="mt-2 text-2xl font-black text-[#202219]">Items</h2>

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
              {order.upiQrCode && <div className="mt-4 flex flex-col items-center rounded-xl bg-white p-4"><img src={order.upiQrCode} alt="Scan to pay by UPI" className="h-52 w-52 rounded-lg" /><p className="mt-2 text-center text-xs font-semibold text-gray-600">Scan this QR with any UPI app</p></div>}
              <a href={order.upiPaymentUrl} className="mt-3 inline-flex rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Open UPI app</a>
            </div>
          )}

          {order.specialInstructions && (
            <p className="mt-3 text-sm text-gray-600">
              Instructions: {order.specialInstructions}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-5">
            <button type="button" onClick={() => setShowInvoice(true)} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-800">View invoice</button>
            <button type="button" onClick={downloadInvoice} className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white">Download</button>
            <button type="button" onClick={() => printInvoice("a4")} className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Print A4</button>
            <button type="button" onClick={() => printInvoice("thermal")} className="rounded-lg border border-orange-300 px-4 py-2.5 text-sm font-semibold text-orange-700">Thermal print</button>
          </div>
        </section>
      </div>
      {showInvoice && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4"><div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between border-b pb-4"><div><p className="text-xl font-black">{order.restaurant?.name}</p><p className="text-xs font-semibold text-orange-600">Developed by Tablyaxentralabs.in</p><p className="mt-1 text-sm font-semibold uppercase tracking-wider text-orange-600">Order invoice</p></div><button type="button" onClick={() => setShowInvoice(false)} className="rounded-lg px-3 py-2 text-2xl text-gray-500">×</button></div><div className="py-5 text-sm"><div className="flex justify-between"><span>Order</span><strong>{order.orderNumber}</strong></div><div className="mt-2 flex justify-between"><span>Type</span><strong>{order.orderType === "delivery" ? "Delivery" : order.orderType === "takeaway" ? "Takeaway" : `Dine-in · Table ${order.tableNumber || ""}`}</strong></div>{order.paymentReference && <div className="mt-2 flex justify-between"><span>Payment reference / UTR</span><strong>{order.paymentReference}</strong></div>}<div className="mt-5 space-y-3 border-y py-4">{order.items?.map((item, index) => <div key={`${item.name}-${index}`} className="flex justify-between"><span>{item.name} × {item.quantity}</span><strong>{formatCurrency(item.total, order.restaurant?.currency || "INR")}</strong></div>)}</div><div className="mt-4 flex justify-between text-lg font-black"><span>Total</span><span>{formatCurrency(order.totalAmount, order.restaurant?.currency || "INR")}</span></div></div><p className="rounded-lg bg-gray-50 p-3 text-xs text-gray-500">System-generated customer receipt. Use A4 or Thermal print according to your printer.</p><div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" onClick={downloadInvoice} className="rounded-lg border px-4 py-2.5 text-sm font-semibold">Download</button><button type="button" onClick={() => printInvoice("a4")} className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Print A4</button><button type="button" onClick={() => printInvoice("thermal")} className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white">Thermal print</button></div></div></div>}
    </main>
  );
}
