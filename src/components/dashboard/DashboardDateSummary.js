"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, IndianRupee, ShoppingBag } from "lucide-react";

const dateInput = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function DashboardDateSummary() {
  const today = dateInput(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if ((from && !to) || (!from && to)) return;
    setLoading(true);
    try {
      const query = from && to ? `from=${from}&to=${to}` : "all=true";
      const response = await fetch(`/api/reports?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load date summary");
      setSummary(result.data.summary); setError("");
    } catch (err) { setError(err.message || "Unable to load date summary"); }
    finally { setLoading(false); }
  }, [from, to]);
  // The report request synchronizes this client view with the selected date range.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  const setToday = () => { const value = dateInput(new Date()); setFrom(value); setTo(value); };
  const setAllTime = () => { setFrom(""); setTo(""); };
  return <section className="mt-6 rounded-2xl border border-[#eee5d7] bg-white p-6 sm:p-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.15em] text-[#e9582a]">Date summary</p><h2 className="mt-2 text-2xl font-black">Orders & receipts</h2><p className="mt-1 text-sm text-[#73746a]">Check orders and receipts for a selected date range.</p></div><div className="flex flex-wrap items-end gap-2"><label className="text-xs font-bold text-[#73746a]">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm text-[#202219]" /></label><label className="text-xs font-bold text-[#73746a]">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-xl border border-[#e5dfd4] bg-white px-3 py-2.5 text-sm text-[#202219]" /></label><button type="button" onClick={setToday} className="rounded-xl bg-[#202219] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#34372b]">Today</button><button type="button" onClick={setAllTime} className="rounded-xl border border-[#e5dfd4] bg-white px-4 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]">All time</button><button type="button" onClick={setAllTime} className="rounded-xl border border-[#e5dfd4] bg-white px-4 py-2.5 text-sm font-bold text-[#56584e] hover:bg-[#f6f2ea]">Clear filters</button></div></div>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <p className="mt-6 text-sm text-[#89877e]">Loading summary...</p> : <div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="flex items-center gap-4 rounded-xl bg-[#edf3e6] p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#54813e]"><ShoppingBag size={20} /></span><div><p className="text-sm font-semibold text-[#54813e]">Total orders</p><p className="mt-1 text-2xl font-black text-[#202219]">{summary?.orders || 0}</p></div></div><div className="flex items-center gap-4 rounded-xl bg-[#fff2d9] p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#a86c17]"><IndianRupee size={20} /></span><div><p className="text-sm font-semibold text-[#a86c17]">Receipts / sales</p><p className="mt-1 text-2xl font-black text-[#202219]">{money(summary?.sales)}</p></div></div><div className="flex items-center gap-4 rounded-xl bg-[#edf3e6] p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#54813e]"><ShoppingBag size={20} /></span><div><p className="text-sm font-semibold text-[#54813e]">Paid payments</p><p className="mt-1 text-2xl font-black text-[#202219]">{summary?.paidOrders || 0}</p><p className="mt-1 text-xs font-semibold text-[#54813e]">{money(summary?.paidSales)} received</p></div></div><div className="flex items-center gap-4 rounded-xl bg-[#fff0e7] p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white  text-[#e9582a]"><IndianRupee size={20} /></span><div><p className="text-sm font-semibold text-[#e9582a]">Pending payments</p><p className="mt-1 text-2xl font-black text-[#202219]">{summary?.pendingPayments || 0}</p><p className="mt-1 text-xs font-semibold text-[#e9582a]">{money(summary?.pendingSales)} pending</p></div></div><div className="flex items-center gap-4 rounded-xl bg-red-50 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-red-700"><ShoppingBag size={20} /></span><div><p className="text-sm font-semibold text-red-700">Cancelled orders</p><p className="mt-1 text-2xl font-black text-[#202219]">{summary?.cancelledOrders || 0}</p><p className="mt-1 text-xs font-semibold text-red-700">{money(summary?.cancelledAmount)} cancelled amount</p></div></div></div>}<p className="mt-4 flex items-center gap-2 text-xs text-[#89877e]"><CalendarDays size={14} />{from && to ? (from === to ? `Showing ${from}` : `Showing ${from} to ${to}`) : "Showing all time"}</p></section>;
}
