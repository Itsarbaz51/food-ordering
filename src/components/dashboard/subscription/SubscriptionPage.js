"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, CreditCard, FileText, Printer, Sparkles, X } from "lucide-react";

export default function SubscriptionPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("monthly");
  const [invoicePayment, setInvoicePayment] = useState(null);
  const [pricing, setPricing] = useState({ monthlyAmount: 0, taxPercent: 0, gstPercent: 0, plans: [] });
  const availablePlans = pricing.plans || [];
  const activePlan = availablePlans.find((item) => item.plan === selectedPlan) || availablePlans[0];
  const currentBase = Number(activePlan?.amount ?? pricing.monthlyAmount ?? 0);
  const baseAmount = currentBase;
  const taxAmount = currentBase * Number(pricing.taxPercent || 0) / 100;
  const gstAmount = taxAmount * Number(pricing.gstPercent || 0) / 100;
  const totalAmount = Math.round((currentBase + taxAmount + gstAmount) * 100) / 100;
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/subscriptions/me", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load subscription");
      setData(result.data); setError("");
    } catch (err) { setError(err.message || "Unable to load subscription"); }
  }, []);
  useEffect(() => { load(); fetch("/api/subscriptions/pricing", { cache: "no-store" }).then((response) => response.json()).then((result) => { if (result.success) setPricing(result.data); }).catch(() => {}); }, [load]);

  async function startPayment() {
    setPaying(true); setError("");
    try {
      const scriptLoaded = await loadRazorpayCheckout();
      if (!scriptLoaded) throw new Error("Unable to load Razorpay Checkout");
      const orderResponse = await fetch("/api/billing/razorpay/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: activePlan?.plan || "monthly" }) });
      const orderResult = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(orderResult.message || "Unable to start payment");
      const orderId = orderResult.data.orderId;
      const checkout = new window.Razorpay({
        key: orderResult.data.keyId,
        amount: orderResult.data.amount,
        currency: orderResult.data.currency,
        name: "Tably",
        description: `${activePlan?.plan || "monthly"} restaurant subscription · ₹${totalAmount}`,
        order_id: orderId,
        prefill: { name: orderResult.data.customerName, email: orderResult.data.customerEmail },
        theme: { color: "#e9582a" },
        handler: async (response) => {
          try {
            const verifyResponse = await fetch("/api/billing/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyResult = await verifyResponse.json();
            if (!verifyResponse.ok) throw new Error(verifyResult.message || "Payment verification failed");
            await load();
            window.location.reload();
          } catch (err) { setError(err.message || "Unable to verify subscription payment"); }
          finally { setPaying(false); }
        },
        modal: { ondismiss: async () => { await closePendingPayment(orderId, "Checkout cancelled by customer"); setPaying(false); await load(); } },
      });
      checkout.on("payment.failed", (response) => {
        closePendingPayment(orderId, response.error?.description || "Razorpay payment failed");
        setError(response.error?.description || "Payment failed. You can try again.");
        setPaying(false);
      });
      checkout.open();
    } catch (err) {
      setError(err.message || "Unable to start payment");
      setPaying(false);
    }
  }

  const subscription = data?.subscription;
  const history = data?.history || [];
  const endDate = subscription?.endDate ? new Date(subscription.endDate) : null;
  const daysRemaining = endDate ? Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / 86400000)) : null;
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-4xl">
    <header><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Plan & billing</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Subscription</h1><p className="mt-2 text-[#73746a]">Review your restaurant plan and current access period.</p></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!data && !error ? <p className="py-20 text-center text-sm text-[#89877e]">Loading subscription...</p> : data && <>
      <section className="mt-7 overflow-hidden rounded-[2rem] bg-[#202219] p-7 text-white sm:p-9"><div className="flex flex-wrap items-start justify-between gap-6"><div><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold capitalize"><Sparkles size={14} className="text-[#ffad8f]" />{subscription?.plan || data.restaurant?.subscriptionStatus || "trial"} plan</span><h2 className="mt-5 text-3xl font-black">{data.restaurant?.name}</h2><p className="mt-2 text-white/60">Your menu, ordering, and kitchen workspace.</p></div><p className="flex items-baseline text-4xl font-black">₹{baseAmount}<span className="ml-2 text-base font-semibold text-white/55">/ {`${subscription?.durationDays || activePlan?.durationDays || 0} days`}</span></p></div><div className="mt-7 grid gap-3 border-t border-white/15 pt-6 sm:grid-cols-2"><div className="flex items-center gap-3"><CalendarDays className="text-[#ffad8f]" size={19} /><div><p className="text-xs text-white/50">Current period ends</p><p className="mt-1 text-sm font-bold">{endDate ? endDate.toLocaleDateString("en-IN", { dateStyle: "long" }) : "No active billing period"}</p></div></div><div className="flex items-center gap-3"><CreditCard className="text-[#ffad8f]" size={19} /><div><p className="text-xs text-white/50">Status</p><p className="mt-1 text-sm font-bold capitalize">{subscription?.status || data.restaurant?.subscriptionStatus || "Not set"}{daysRemaining !== null && ` · ${daysRemaining} days remaining`}</p></div></div></div></section>
      <section className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-6"><div><h3 className="text-lg font-black text-[#202219]">Choose your subscription plan</h3><p className="mt-1 text-sm text-[#73746a]">Select an active plan. Taxes are calculated before secure checkout.</p></div>{availablePlans.length ? <><div className="mt-5 grid gap-3 sm:grid-cols-3">{availablePlans.map((item) => <button type="button" key={item.plan} onClick={() => setSelectedPlan(item.plan)} disabled={paying} className={`relative rounded-2xl border p-4 text-left transition ${activePlan?.plan === item.plan ? "border-[#e9582a] bg-[#fff8f3] ring-2 ring-[#e9582a]/15" : "border-[#eee5d7] hover:border-orange-200"}`}><span className="flex items-center justify-between"><span className="font-black capitalize">{item.plan}</span>{item.isPopular && <span className="rounded-full bg-[#e9582a] px-2 py-1 text-[10px] font-black uppercase text-white">Popular</span>}</span><span className="mt-3 block text-2xl font-black">&#8377;{Number(item.amount).toLocaleString("en-IN")}<span className="ml-1 text-xs font-semibold text-[#89877e]">/ {`${item.durationDays} days`}</span></span><span className="mt-1 block text-xs text-[#73746a]">{`${item.durationDays} days access`}</span></button>)}</div><div className="mt-5 grid gap-3 rounded-xl bg-[#faf8f3] p-4 text-sm text-[#56584e]"><div className="flex justify-between"><span>Subscription</span><span>&#8377;{baseAmount.toFixed(2)}</span></div><div className="flex justify-between"><span>Tax ({pricing.taxPercent}%)</span><span>&#8377;{taxAmount.toFixed(2)}</span></div><div className="flex justify-between"><span>GST ({pricing.gstPercent}% of tax)</span><span>&#8377;{gstAmount.toFixed(2)}</span></div><div className="flex justify-between border-t border-[#e5dfd4] pt-3 font-black text-[#202219]"><span>Total</span><span>&#8377;{totalAmount.toFixed(2)}</span></div></div><button onClick={startPayment} disabled={paying || !activePlan} className="mt-4 w-full rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-bold text-white hover:bg-[#cf4821] disabled:opacity-50">{paying ? "Opening secure checkout..." : `Continue with ${activePlan?.plan || "plan"} - INR ${totalAmount.toFixed(2)}`}</button></> : <p className="mt-5 rounded-xl bg-[#fff7e7] p-4 text-sm text-[#77551b]">No subscription plans are available right now. Please contact the platform administrator.</p>}<ul className="mt-5 grid gap-3 text-sm text-[#56584e] sm:grid-cols-2">{["Products and category management", "Kitchen order workflow", "Customer order tracking", "Customer directory", "Expense records and reports", "Restaurant profile and settings"].map((feature) => <li key={feature} className="flex items-center gap-2"><Check size={16} className="text-[#32825a]" />{feature}</li>)}</ul><p className="mt-5 rounded-xl bg-[#fff7e7] p-4 text-sm leading-6 text-[#77551b]">Razorpay securely processes the platform subscription. Food order UPI payments go directly to your restaurant&apos;s UPI ID.</p></section>
      <section className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-6"><h3 className="text-lg font-black text-[#202219]">Subscription history</h3><p className="mt-1 text-sm text-[#73746a]">Your Razorpay payments and subscription renewals.</p>{history.length ? <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="border-b border-[#eee5d7] text-xs uppercase text-[#89877e]"><tr><th className="pb-3">Date</th><th className="pb-3">Payment ID</th><th className="pb-3">Order ID</th><th className="pb-3">Amount</th><th className="pb-3">Status</th><th className="pb-3">Invoice</th></tr></thead><tbody className="divide-y divide-[#f0eee9]">{history.map((payment) => <tr key={payment._id}><td className="py-3">{new Date(payment.paidAt || payment.createdAt).toLocaleDateString("en-IN")}</td><td className="py-3 font-semibold text-[#202219]">{payment.transactionId || "Pending"}</td><td className="py-3 text-[#73746a]">{payment.providerOrderId || "—"}</td><td className="py-3 font-semibold">₹{Number(payment.amount || 0).toLocaleString("en-IN")}</td><td className="py-3 capitalize">{payment.status}</td><td className="py-3"><button type="button" onClick={() => setInvoicePayment(payment)} disabled={payment.status !== "paid"} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5dfd4] px-3 py-2 text-xs font-bold text-[#202219] hover:border-[#e9582a] hover:text-[#e9582a] disabled:cursor-not-allowed disabled:opacity-40"><FileText size={14} />View invoice</button></td></tr>)}</tbody></table></div> : <p className="mt-5 rounded-xl bg-[#faf8f3] p-4 text-sm text-[#73746a]">No subscription payments yet.</p>}</section>
      {invoicePayment && <SubscriptionInvoice payment={invoicePayment} restaurant={data.restaurant} pricing={pricing} onClose={() => setInvoicePayment(null)} />}
    </>}
  </div></main>;
}

async function closePendingPayment(orderId, reason) {
  try {
    await fetch("/api/billing/razorpay/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, reason }) });
  } catch {
    // The payment remains safely non-paid if the browser closes before this request finishes.
  }
}

function SubscriptionInvoice({ payment, restaurant, pricing, onClose }) {
  const total = Number(payment.amount || 0);
  const taxRate = Number(pricing?.taxPercent || 0) / 100;
  const gstRate = Number(pricing?.gstPercent || 0) / 100;
  const base = total / (1 + taxRate + taxRate * gstRate);
  const tax = base * taxRate;
  const gst = tax * gstRate;
  const invoiceNumber = `INV-${String(payment._id).slice(-8).toUpperCase()}`;
  const date = new Date(payment.paidAt || payment.createdAt);
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4 sm:p-8"><div className="invoice-print-area mx-auto max-w-2xl rounded-2xl bg-white p-6 text-[#202219] shadow-2xl sm:p-10"><div className="flex items-start justify-between border-b border-[#eee5d7] pb-6"><div><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e9582a] text-lg font-black text-white">T</span><span className="text-2xl font-black">{restaurant?.name || "Restaurant"}</span></div><p className="mt-3 text-xs font-bold uppercase tracking-[.15em] text-[#e9582a]">Tax invoice</p><p className="mt-1 text-xs font-semibold text-[#e9582a]">Developed by Tablyaxentralabs.in</p><p className="mt-1 text-xs text-[#73746a]">System-generated invoice</p></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-[#73746a] hover:bg-[#faf8f3]" aria-label="Close invoice"><X size={20} /></button></div><div className="grid gap-5 border-b border-[#eee5d7] py-6 text-sm sm:grid-cols-2"><div><p className="text-xs uppercase text-[#89877e]">Billed to</p><p className="mt-1 font-bold">{restaurant?.name || "Restaurant"}</p><p className="mt-1 text-[#73746a]">Restaurant subscription</p></div><div className="sm:text-right"><p><span className="text-[#73746a]">Invoice no. </span><span className="font-bold">{invoiceNumber}</span></p><p className="mt-1"><span className="text-[#73746a]">Invoice date </span><span className="font-bold">{date.toLocaleDateString("en-IN")}</span></p></div></div><div className="py-6"><div className="flex justify-between border-b border-[#eee5d7] pb-3 text-xs font-bold uppercase text-[#89877e]"><span>Description</span><span>Amount</span></div><div className="flex justify-between py-4 text-sm"><span>Tably restaurant subscription</span><span>₹{base.toFixed(2)}</span></div><div className="space-y-2 border-t border-[#f0eee9] pt-4 text-sm text-[#56584e]"><div className="flex justify-between"><span>Tax ({pricing.taxPercent}%)</span><span>₹{tax.toFixed(2)}</span></div><div className="flex justify-between"><span>GST ({pricing.gstPercent}% of tax)</span><span>₹{gst.toFixed(2)}</span></div><div className="flex justify-between border-t border-[#eee5d7] pt-4 text-base font-black text-[#202219]"><span>Total paid</span><span>₹{total.toFixed(2)}</span></div></div></div><div className="rounded-xl bg-[#faf8f3] p-4 text-xs text-[#73746a]"><p><span className="font-bold text-[#202219]">Payment ID:</span> {payment.transactionId || "—"}</p><p className="mt-1"><span className="font-bold text-[#202219]">Razorpay order ID:</span> {payment.providerOrderId || "—"}</p><p className="mt-3">This invoice was generated automatically by the Tably system. No signature is required.</p></div><div className="mt-6 flex justify-end gap-3 print:hidden"><button type="button" onClick={onClose} className="rounded-xl border border-[#e5dfd4] px-4 py-2.5 text-sm font-bold">Close</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#202219] px-4 py-2.5 text-sm font-bold text-white"><Printer size={16} />Print / Save PDF</button></div></div></div>;
}

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    if (existing) {
      if (existing.dataset.loaded === "true") return resolve(Boolean(window.Razorpay));
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.dataset.razorpayCheckout = "true";
    script.onload = () => { script.dataset.loaded = "true"; resolve(true); };
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}


