"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, CreditCard, Sparkles } from "lucide-react";

export default function SubscriptionPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/subscriptions/me", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load subscription");
      setData(result.data); setError("");
    } catch (err) { setError(err.message || "Unable to load subscription"); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function startPayment() {
    setPaying(true); setError("");
    try {
      const scriptLoaded = await loadRazorpayCheckout();
      if (!scriptLoaded) throw new Error("Unable to load Razorpay Checkout");
      const orderResponse = await fetch("/api/billing/razorpay/order", { method: "POST" });
      const orderResult = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(orderResult.message || "Unable to start payment");
      const checkout = new window.Razorpay({
        key: orderResult.data.keyId,
        amount: orderResult.data.amount,
        currency: orderResult.data.currency,
        name: "Tably",
        description: "Monthly restaurant subscription · ₹299",
        order_id: orderResult.data.orderId,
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
          } catch (err) { setError(err.message || "Unable to verify subscription payment"); }
          finally { setPaying(false); }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      checkout.on("payment.failed", (response) => {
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
  const endDate = subscription?.endDate ? new Date(subscription.endDate) : null;
  const daysRemaining = endDate ? Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / 86400000)) : null;
  return <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-4xl">
    <header><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Plan & billing</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Subscription</h1><p className="mt-2 text-[#73746a]">Review your restaurant plan and current access period.</p></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!data && !error ? <p className="py-20 text-center text-sm text-[#89877e]">Loading subscription...</p> : data && <>
      <section className="mt-7 overflow-hidden rounded-[2rem] bg-[#202219] p-7 text-white sm:p-9"><div className="flex flex-wrap items-start justify-between gap-6"><div><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold capitalize"><Sparkles size={14} className="text-[#ffad8f]" />{subscription?.plan || data.restaurant?.subscriptionStatus || "trial"} plan</span><h2 className="mt-5 text-3xl font-black">{data.restaurant?.name}</h2><p className="mt-2 text-white/60">Your menu, ordering, and kitchen workspace.</p></div><p className="flex items-baseline text-4xl font-black">₹299<span className="ml-2 text-base font-semibold text-white/55">/ month</span></p></div><div className="mt-7 grid gap-3 border-t border-white/15 pt-6 sm:grid-cols-2"><div className="flex items-center gap-3"><CalendarDays className="text-[#ffad8f]" size={19} /><div><p className="text-xs text-white/50">Current period ends</p><p className="mt-1 text-sm font-bold">{endDate ? endDate.toLocaleDateString("en-IN", { dateStyle: "long" }) : "No active billing period"}</p></div></div><div className="flex items-center gap-3"><CreditCard className="text-[#ffad8f]" size={19} /><div><p className="text-xs text-white/50">Status</p><p className="mt-1 text-sm font-bold capitalize">{subscription?.status || data.restaurant?.subscriptionStatus || "Not set"}{daysRemaining !== null && ` · ${daysRemaining} days remaining`}</p></div></div></div></section>
      <section className="mt-5 rounded-2xl border border-[#eee5d7] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h3 className="text-lg font-black text-[#202219]">Included in your plan</h3><p className="mt-1 text-sm text-[#73746a]">₹299 buys the next 30 days. Renew manually each month.</p></div><button onClick={startPayment} disabled={paying} className="rounded-xl bg-[#e9582a] px-5 py-3 text-sm font-bold text-white hover:bg-[#cf4821] disabled:opacity-50">{paying ? "Opening secure checkout..." : subscription?.status === "active" ? "Renew with Razorpay" : "Subscribe with Razorpay"}</button></div><ul className="mt-5 grid gap-3 text-sm text-[#56584e] sm:grid-cols-2">{["Products and category management", "Kitchen order workflow", "Customer order tracking", "Customer directory", "Expense records and reports", "Restaurant profile and settings"].map((feature) => <li key={feature} className="flex items-center gap-2"><Check size={16} className="text-[#32825a]" />{feature}</li>)}</ul><p className="mt-5 rounded-xl bg-[#fff7e7] p-4 text-sm leading-6 text-[#77551b]">Razorpay securely processes the platform subscription. Food order UPI payments go directly to your restaurant’s UPI ID.</p></section>
    </>}
  </div></main>;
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
