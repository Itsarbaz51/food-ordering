"use client";

import { useCallback, useEffect, useState } from "react";
import { IndianRupee, Search, X } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function PaymentsManager() {
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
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

  const filtered = payments.filter((payment) => `${payment.orderId?.orderNumber || ""} ${payment.orderId?.customerName || ""} ${payment.method} ${payment.status}`.toLowerCase().includes(search.toLowerCase()));
  const pending = payments.filter((payment) => payment.status === "pending").reduce((total, payment) => total + payment.amount, 0);

  return (
    <main className="px-5 py-7 sm:px-8"><div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Money in</p><h1 className="mt-2 text-3xl font-black text-[#202219] sm:text-4xl">Payments</h1><p className="mt-2 text-[#73746a]">Review order payments and record cash collected at the restaurant.</p></div><label className="flex w-full items-center gap-2 rounded-xl border border-[#e5dfd4] bg-white px-3.5 sm:w-72"><Search size={17} className="text-[#89877e]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search payments..." className="w-full py-3 text-sm outline-none" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-md p-1 text-[#89877e] hover:bg-[#f1ece2] hover:text-[#202219]"><X size={16} /></button>}</label></header>
      <section className="mt-6 flex items-center gap-4 rounded-2xl border border-[#eee5d7] bg-white p-5"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#fff2d9] text-[#a86c17]"><IndianRupee size={20} /></span><div><p className="text-sm font-semibold text-[#73746a]">Awaiting collection</p><p className="text-2xl font-black text-[#202219]">{money(pending)}</p></div></section>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#eee5d7] bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#faf8f3] text-xs uppercase tracking-wider text-[#89877e]"><tr>{["Order", "Customer", "Method", "Status", "Amount", "Date", "Action"].map((label) => <th key={label} className="px-5 py-4 font-bold">{label}</th>)}</tr></thead><tbody className="divide-y divide-[#f0eee9]">{loading ? <tr><td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">Loading payments...</td></tr> : filtered.length ? filtered.map((payment) => <tr key={payment._id}><td className="px-5 py-4 font-bold">{payment.orderId?.orderNumber || "Subscription"}</td><td className="px-5 py-4">{payment.orderId?.customerName || "—"}</td><td className="px-5 py-4 capitalize">{payment.provider || payment.method}</td><td className="px-5 py-4"><span className="rounded-full bg-[#f1ece2] px-2.5 py-1 text-xs font-bold capitalize">{payment.status}</span>{payment.manualReference && <span className="mt-1 block text-xs text-[#89877e]">Ref: {payment.manualReference}</span>}</td><td className="px-5 py-4 font-bold">{money(payment.amount)}</td><td className="px-5 py-4">{new Date(payment.createdAt).toLocaleDateString("en-IN")}</td><td className="px-5 py-4">{payment.status === "pending" && payment.provider !== "razorpay" ? <button disabled={working === payment._id} onClick={() => collect(payment)} className="rounded-lg bg-[#e9582a] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{working === payment._id ? "Saving..." : payment.method === "cod" ? "Mark collected" : "Confirm UPI"}</button> : <span className="text-xs text-[#89877e]">—</span>}</td></tr>) : <tr><td colSpan={7} className="px-5 py-16 text-center text-[#89877e]">No payments found.</td></tr>}</tbody></table></div>
    </div></main>
  );
}
