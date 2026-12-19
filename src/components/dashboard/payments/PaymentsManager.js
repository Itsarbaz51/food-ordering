"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, IndianRupee, MessageCircle, Printer, Search, X } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function PaymentsManager() {
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/payments", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load payments");
      setPayments(result.data || []);
      setError("");
    } catch (err) { setError(err.message || "Unable to load payments"); }
    finally { setLoading(false); }
  }, []);
  // Loading payments synchronizes this client view with the authenticated API.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  async function collect(payment) {
    const isUpi = payment.method === "online" && payment.provider !== "razorpay";
    const manualReference = isUpi ? window.prompt("Verify the transfer in your UPI app, then enter its UTR/reference number:") : "";
    if (isUpi && !manualReference) return;
    setWorking(payment._id);
    try {
      const response = await fetch(`/api/payments/${payment._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: isUpi ? "confirm-upi" : "collect-cod", ...(isUpi ? { manualReference: manualReference.trim() } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to record payment");
      await load();
    } catch (err) { setError(err.message || "Unable to record payment"); }
    finally { setWorking(""); }
  }

  function sharePaymentOnWhatsApp(payment) {
    const order = payment.orderId;
    const upiUrl = payment.receiverUpiId
      ? `upi://pay?pa=${encodeURIComponent(payment.receiverUpiId)}&pn=${encodeURIComponent(payment.receiverName || "Restaurant")}&am=${encodeURIComponent(Number(payment.amount || 0).toFixed(2))}&cu=INR&tn=${encodeURIComponent(order?.orderNumber || "Food order")}`
      : "";
    const items = order?.items?.map((item) => `${item.name} x${item.quantity}`).join(", ") || "your food order";
    const message = `Hello ${order?.customerName || "there"},\n\nPayment is pending for your order ${order?.orderNumber || ""}.\nItems: ${items}\nAmount: ${money(payment.amount)}\n\nPlease pay via UPI${upiUrl ? `:\n${upiUrl}` : " using the restaurant UPI details"}.\nAfter payment, please share the UTR/reference number.\n\nThank you!`;
    const phone = String(order?.customerPhone || "").replace(/\D/g, "");
    window.open(`https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  const filtered = payments.filter((payment) => `${payment.orderId?.orderNumber || ""} ${payment.orderId?.customerName || ""} ${payment.method} ${payment.status}`.toLowerCase().includes(search.toLowerCase()));
  const pending = payments.filter((payment) => payment.status === "pending").reduce((total, payment) => total + payment.amount, 0);

  return (
    <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Money in</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Payments</h1><p className="mt-2 text-[#73746a]">Review order payments and record cash collected at the restaurant.</p></div><label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-72"><Search size={17} className="text-[#89877e]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search payments..." className="w-full py-3 text-sm outline-none" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"><X size={16} /></button>}</label></header>
      <section className="mt-6 flex items-center gap-4 rounded-2xl border border-[#eee5d7] bg-white p-5"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#fff2d9] text-[#a86c17]"><IndianRupee size={20} /></span><div><p className="text-sm font-semibold text-[#73746a]">Awaiting collection</p><p className="text-2xl font-black text-[#202219]">{money(pending)}</p></div></section>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Order", "Customer", "Method", "Status", "Amount", "Date", "Receipt", "Action"].map((label) => <th key={label} className="px-5 py-4 font-bold">{label}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <tr><td colSpan={8} className="px-5 py-16 text-center text-[#89877e]">Loading payments...</td></tr> : filtered.length ? filtered.map((payment) => <tr key={payment._id}><td className="px-5 py-4 font-bold">{payment.orderId?.orderNumber}</td><td className="px-5 py-4">{payment.orderId?.customerName || "—"}</td><td className="px-5 py-4 capitalize">{payment.provider || payment.method}</td><td className="px-5 py-4"><span className="rounded-full bg-[#f1ece2] px-2.5 py-1 text-xs font-bold capitalize">{payment.status}</span>{payment.manualReference && <span className="mt-1 block text-xs text-[#89877e]">Ref: {payment.manualReference}</span>}</td><td className="px-5 py-4 font-bold">{money(payment.amount)}</td><td className="px-5 py-4">{new Date(payment.createdAt).toLocaleDateString("en-IN")}</td><td className="px-5 py-4"><button type="button" onClick={() => setReceipt(payment)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5dfd4] px-3 py-2 text-xs font-bold text-[#202219] hover:border-[#e9582a] hover:text-[#e9582a]"><FileText size={14} />View</button></td><td className="px-5 py-4">{payment.status === "pending" && payment.provider !== "razorpay" ? <button disabled={working === payment._id} onClick={() => collect(payment)} className="rounded-lg bg-[#e9582a] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{working === payment._id ? "Saving..." : payment.method === "cod" ? "Mark collected" : "Confirm UPI"}</button> : <span className="text-xs text-[#89877e]">—</span>}</td></tr>) : <tr><td colSpan={8} className="px-5 py-16 text-center text-[#89877e]">No order payments found.</td></tr>}</tbody></table></div>
      {receipt && <OrderReceipt payment={receipt} onClose={() => setReceipt(null)} onShare={() => sharePaymentOnWhatsApp(receipt)} />}
    </div></main>
  );
}

export function OrderReceipt({ payment, onClose, onShare }) {
  const order = payment.orderId;
  const paymentReference = payment.manualReference || payment.transactionId || "";
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4 sm:p-8"><div className="invoice-print-area mx-auto max-w-2xl rounded-2xl bg-white p-6 text-[#202219] shadow-2xl sm:p-10"><div className="flex items-start justify-between border-b border-[#eee5d7] pb-5"><div><p className="text-2xl font-black">{order?.restaurantId?.name || "Restaurant"}</p><p className="mt-1 text-xs font-semibold text-[#e9582a]">Developed by Tablyaxentralabs.in</p><p className="mt-2 text-xs font-bold uppercase tracking-[.15em] text-[#e9582a]">Order receipt</p><p className="mt-1 text-xs text-[#73746a]">System-generated receipt</p></div><button type="button" onClick={onClose} aria-label="Close receipt" className="rounded-lg p-2 text-[#73746a] hover:bg-[#faf8f3]"><X size={20} /></button></div><div className="grid gap-3 border-b border-[#eee5d7] py-5 text-sm sm:grid-cols-2"><div><p className="text-xs uppercase text-[#89877e]">Customer</p><p className="mt-1 font-bold">{order?.customerName || "Customer"}</p><p className="mt-1 text-[#73746a]">{order?.customerPhone || "—"}</p></div><div className="sm:text-right"><p><span className="text-[#73746a]">Order </span><span className="font-bold">{order?.orderNumber}</span></p><p className="mt-1"><span className="text-[#73746a]">Date </span><span className="font-bold">{new Date(payment.createdAt).toLocaleString("en-IN")}</span></p></div></div><div className="py-5"><div className="flex justify-between border-b border-[#eee5d7] pb-3 text-xs font-bold uppercase text-[#89877e]"><span>Item</span><span>Total</span></div>{(order?.items || []).map((item, index) => <div key={`${item.name}-${index}`} className="flex justify-between gap-4 py-3 text-sm"><span>{item.name} × {item.quantity}</span><span>{money(item.total ?? item.price * item.quantity)}</span></div>)}<div className="space-y-2 border-t border-[#eee5d7] pt-4 text-sm text-[#56584e]"><div className="flex justify-between"><span>Subtotal</span><span>{money(order?.subtotal)}</span></div>{order?.taxAmount ? <div className="flex justify-between"><span>Tax</span><span>{money(order.taxAmount)}</span></div> : null}{order?.discountAmount ? <div className="flex justify-between"><span>Discount</span><span>-{money(order.discountAmount)}</span></div> : null}<div className="flex justify-between border-t border-[#eee5d7] pt-3 text-base font-black text-[#202219]"><span>Total</span><span>{money(payment.amount ?? order?.totalAmount)}</span></div></div></div><div className="rounded-xl bg-[#faf8f3] p-4 text-xs text-[#73746a]"><p><span className="font-bold text-[#202219]">Payment status:</span> {payment.status}</p><p className="mt-1"><span className="font-bold text-[#202219]">Method:</span> {payment.method}</p>{paymentReference && <p className="mt-1"><span className="font-bold text-[#202219]">Reference / UTR:</span> {paymentReference}</p>}<p className="mt-3">This receipt was generated automatically by the Tably system.</p></div><div className="mt-5 flex justify-end gap-3 print:hidden"><button type="button" onClick={onClose} className="rounded-xl border border-[#e5dfd4] px-4 py-2.5 text-sm font-bold">Close</button>{payment.method === "online" && payment.status === "pending" && <button type="button" onClick={onShare} className="inline-flex items-center gap-2 rounded-xl bg-[#25d366] px-4 py-2.5 text-sm font-bold text-white"><MessageCircle size={16} />WhatsApp payment</button>}<button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#202219] px-4 py-2.5 text-sm font-bold text-white"><Printer size={16} />Print / Save PDF</button></div></div></div>;
}
